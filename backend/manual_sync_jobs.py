"""Durable, resumable admin refreshes across all eligible Instagram submissions."""
import json
import time

from fastapi import BackgroundTasks, Depends, HTTPException
from sqlalchemy import text


class ManualSyncJobs:
    def __init__(self, api, service):
        self.api, self.service = api, service

        @api.app.post('/admin/instagram/sync-all')
        def start(background_tasks: BackgroundTasks, user=Depends(api.require_admin)):
            job = self.enqueue(user, None)
            background_tasks.add_task(self.process)
            return self.public(job)

        @api.app.post('/admin/ambassadors/{ambassador_id}/sync-instagram-metrics')
        def start_ambassador(ambassador_id: int, background_tasks: BackgroundTasks, user=Depends(api.require_admin)):
            with api.engine.connect() as conn:
                if not conn.execute(text('SELECT 1 FROM ambassadors WHERE ambassador_id=:id'), {'id':ambassador_id}).scalar():
                    raise HTTPException(404, 'Ambassador not found.')
            job = self.enqueue(user, ambassador_id)
            background_tasks.add_task(self.process)
            return self.public(job)

        @api.app.get('/admin/instagram/sync-job')
        def status(user=Depends(api.require_admin), ambassador_id: int | None = None):
            with api.engine.connect() as conn:
                job = conn.execute(text('SELECT * FROM instagram_manual_jobs WHERE ambassador_id IS NOT DISTINCT FROM :id ORDER BY job_id DESC LIMIT 1'), {'id':ambassador_id}).mappings().first()
            return self.public(job) if job else None

    def enqueue(self, user, ambassador_id):
        with self.api.engine.begin() as conn:
            conn.execute(text('SELECT pg_advisory_xact_lock(826034)'))
            job = conn.execute(text("SELECT * FROM instagram_manual_jobs WHERE status IN ('QUEUED','RUNNING') AND ambassador_id IS NOT DISTINCT FROM :id ORDER BY job_id LIMIT 1"), {'id':ambassador_id}).mappings().first()
            if not job:
                ids = [row['post_id'] for row in self.service.targets(ambassador_id=ambassador_id)]
                job = conn.execute(text("""INSERT INTO instagram_manual_jobs(requested_by,target_post_ids,total,ambassador_id)
                    VALUES(:user,CAST(:ids AS JSONB),:total,:ambassador) RETURNING *"""),
                    {'user':user['user_id'], 'ids':json.dumps(ids), 'total':len(ids), 'ambassador':ambassador_id}).mappings().one()
        return job

    @staticmethod
    def public(job):
        return {key:job[key] for key in ('job_id','ambassador_id','status','total','processed','succeeded','failed','last_error','created_at','completed_at')}

    def process(self):
        # A session lock prevents overlapping background and scheduler runners.
        with self.api.engine.connect() as lock:
            if not lock.execute(text('SELECT pg_try_advisory_lock(826033)')).scalar():
                return
            try:
                with self.api.engine.begin() as conn:
                    job = conn.execute(text("UPDATE instagram_manual_jobs SET status='RUNNING',updated_at=CURRENT_TIMESTAMP WHERE job_id=(SELECT job_id FROM instagram_manual_jobs WHERE status IN ('QUEUED','RUNNING') ORDER BY job_id LIMIT 1) RETURNING *")).mappings().first()
                if not job:
                    return
                job = dict(job)
                changed = set(job['changed_campaign_ids'])
                deadline = time.monotonic()+40
                while job['processed'] < job['total'] and time.monotonic() < deadline:
                    post_id = job['target_post_ids'][job['processed']]
                    try:
                        result = self.service.sync_post(post_id, force=True, manual=True)
                        job['succeeded'] += 1
                        if result['changed']:
                            changed.add(result['campaign_id'])
                    except Exception:
                        # Per-post status exposes safe failure details; no raw tokens/errors here.
                        job['failed'] += 1
                    job['processed'] += 1
                    with self.api.engine.begin() as conn:
                        conn.execute(text("""UPDATE instagram_manual_jobs SET processed=:processed,
                            succeeded=:succeeded,failed=:failed,changed_campaign_ids=CAST(:changed AS JSONB),
                            updated_at=CURRENT_TIMESTAMP WHERE job_id=:job"""),
                            {**{k:job[k] for k in ('processed','succeeded','failed')},
                             'changed':json.dumps(sorted(changed)), 'job':job['job_id']})
                if job['processed'] == job['total']:
                    for campaign in changed:
                        try:
                            self.service.recalculate(campaign)
                        except Exception:
                            with self.api.engine.begin() as conn:
                                conn.execute(text("UPDATE instagram_manual_jobs SET last_error='Metrics processed; ranking recalculation will be retried.' WHERE job_id=:job"), {'job':job['job_id']})
                            return
                    with self.api.engine.begin() as conn:
                        conn.execute(text("""UPDATE instagram_manual_jobs SET status=:status,last_error=NULL,
                            completed_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE job_id=:job"""),
                            {'job':job['job_id'], 'status':'PARTIAL' if job['failed'] else 'COMPLETED'})
            finally:
                lock.execute(text('SELECT pg_advisory_unlock(826033)'))

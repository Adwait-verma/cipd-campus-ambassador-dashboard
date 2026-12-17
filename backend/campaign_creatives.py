from urllib.parse import urlparse

from fastapi import HTTPException


def creative_link(value: str | None) -> str | None:
    if not value or not value.strip():
        return None
    value = value.strip()
    try:
        url = urlparse(value)
        if url.scheme == 'https' and url.netloc.lower() in ('drive.google.com', 'docs.google.com') and url.path not in ('', '/'):
            return value
    except ValueError:
        pass
    raise HTTPException(400, 'Enter a Google Drive file or folder link for the approved campaign content.')

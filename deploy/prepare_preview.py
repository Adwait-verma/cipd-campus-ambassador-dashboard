"""Create fresh preview secrets on the target machine without printing them."""
import base64
import os
import secrets
from pathlib import Path


def main():
    root = Path(__file__).resolve().parent
    target = root / '.env'
    content = (root / '.env.example').read_text(encoding='utf-8')
    values = {
        'POSTGRES_PASSWORD': secrets.token_hex(32),
        'JWT_SECRET': secrets.token_hex(32),
        'TOKEN_ENCRYPTION_KEY': base64.urlsafe_b64encode(os.urandom(32)).decode(),
    }
    for key, value in values.items():
        content = content.replace(f'{key}=\n', f'{key}={value}\n')
    # Exclusive creation prevents replacing an existing database/encryption key.
    fd = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, 'w', encoding='utf-8', newline='\n') as stream:
        stream.write(content)
    print('Created private preview configuration. Email and Instagram sync remain disabled.')


if __name__ == '__main__':
    main()

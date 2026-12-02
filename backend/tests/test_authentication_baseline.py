"""Guard the original core, plus the user-approved insights scope addition.

Only instagram_authorize differs from commit 167de8a: it now requests the
insights permission needed for campaign metrics. The other eight functions
retain their exact original source and AST checksums.
"""
import ast
import hashlib
import unittest
from pathlib import Path

BASELINE = {
    "create_oauth_state": "5790af68e84e2731e4cd4e48c06141e66af64794999948f86bdb8cf562ec6d97",
    "verify_oauth_state": "634816ea776ffe697d0c31c587b52de1e02c0f5ced3021ad339496c42469ebc4",
    "get_valid_instagram_token": "d074c2f8087417304add8cc0a1eb2be3a0b976646f014ffe7ec6833d6a2e3f05",
    "_normalize_permalink": "e39c8fa37dbfcbd5ea6773cfe587608b1c7699fe83a2f38994bc9b001a5335ff",
    "resolve_instagram_media_id": "85a54e781d014c455063910ac28e96fbe06be9974ad47845b752f7eb966e39dc",
    "instagram_authorize": "0370768d2cd8eba0bc3fbf8f70b68f92de5aa970f97e8f417dccb3bb55739a8f",
    "instagram_callback": "8d9dbd067b351d9f36f6d523dbd6840faee1b57a56c51d69050608c71f77bbd4",
    "encrypt_token": "5d3486ec361abea915e8ac0655870acd40915281fc4cc68ac31e2bbcaffaa2dc",
    "decrypt_token": "c90ec7d9c3a98d1852bbe31b38cc2ffde2bc73e0f018d09be124813525aa21c2"
}
SOURCE_BASELINE = {
    "create_oauth_state": "707faa7c4816fd51088eb3498fbd79a741a4a8a1a1b17c7d5e362020bbf7dfb7",
    "verify_oauth_state": "efe7707f91d68ce84b24a6f3d14eec13836dbf8b55f4c1cece52a3f7cd6caa04",
    "get_valid_instagram_token": "a908ed0bcf08c58b62723b0b42c28309ab33859d37898e6dd7aa1ad64a0a7092",
    "_normalize_permalink": "c02eb7774f20665e01f020416c6290df8cd3475502b7585f633b76b309ebe429",
    "resolve_instagram_media_id": "79d46066f760bd85cb8a5971d6632601abd41074a614b215e16f7176e36d71aa",
    "instagram_authorize": "64398eab76bef17087a69309132c2ba4ec2b8cfdec3699c63802e7c0ebbf0128",
    "instagram_callback": "dbf0623b55419c8fc1eb51f9a6f2aa77704a1fe4fa91da62b68ec8454a47adb1",
    "encrypt_token": "e673b7f221726616434c8b3b4763b5328a79a6039c4cc7d8d3bbc37176dcedd9",
    "decrypt_token": "5bc3c5de16cd19747ec69389fd39a33ee3a72e349d49b380f72c47026af28eff"
}

def canonical_ast(node):
    """Keep fingerprints identical on Python 3.12/3.14 despite dump formatting."""
    if isinstance(node, ast.AST):
        return [type(node).__name__, [(name, canonical_ast(value))
                for name, value in ast.iter_fields(node) if value is not None and value != []]]
    if isinstance(node, list):
        return [canonical_ast(value) for value in node]
    return node


class AuthenticationBaselineTests(unittest.TestCase):
    def test_authentication_functions_match_reviewed_baseline(self):
        source = Path(__file__).parents[1].joinpath('main.py').read_text(encoding='utf-8')
        functions = {node.name:node for node in ast.parse(source).body if isinstance(node,ast.FunctionDef)}
        for name, expected in BASELINE.items():
            with self.subTest(function=name):
                actual = hashlib.sha256(repr(canonical_ast(functions[name])).encode()).hexdigest()
                self.assertEqual(actual, expected, f'{name} differs from the reviewed authentication baseline.')

    def test_authentication_source_matches_reviewed_baseline(self):
        source = Path(__file__).parents[1].joinpath('main.py').read_text(encoding='utf-8')
        functions = {node.name:node for node in ast.parse(source).body if isinstance(node,ast.FunctionDef)}
        for name, expected in SOURCE_BASELINE.items():
            with self.subTest(function=name):
                actual = hashlib.sha256(ast.get_source_segment(source,functions[name]).encode()).hexdigest()
                self.assertEqual(actual, expected, f'{name} source text differs from the original.')

import importlib.util
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('lists_build', ROOT / 'scripts' / 'build.py')
build = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build)


class ParseBlocksTests(unittest.TestCase):
    def test_parses_markdown_table_rows(self):
        blocks = [
            {'md': '# Covers'},
            {'table': [
                '| Song | Artist | Duration |',
                '| --- | --- | --- |',
                '| Song A | Artist A | 3:00 |',
                '| Song B | Artist B | 4:15 |',
            ]},
        ]
        rows, detail = build.parse_blocks(blocks)
        self.assertEqual(detail, '# Covers')
        self.assertEqual(rows, [
            {'Song': 'Song A', 'Artist': 'Artist A', 'Duration': '3:00'},
            {'Song': 'Song B', 'Artist': 'Artist B', 'Duration': '4:15'},
        ])

    def test_multiple_tables_and_missing_cells(self):
        blocks = [{'table': [
            '| Title | Author |',
            '| --- | --- |',
            '| Book A | Author A |',
            '| Book B |',
        ]}]
        rows, _ = build.parse_blocks(blocks)
        self.assertEqual(rows[1], {'Title': 'Book B', 'Author': ''})

    def test_empty_blocks(self):
        self.assertEqual(build.parse_blocks([]), ([], ''))
        self.assertEqual(build.parse_blocks([{'md': ''}]), ([], ''))


class BookmarkTests(unittest.TestCase):
    def test_flattens_nested_bookmark_tree(self):
        tree = {
            'type': 'text/x-moz-place-container', 'title': '',
            'children': [
                {'type': 'text/x-moz-place-container', 'title': 'Work', 'children': [
                    {'type': 'text/x-moz-place', 'title': 'Docs', 'uri': 'https://example.test/docs', 'dateAdded': 1},
                ]},
                {'type': 'text/x-moz-place', 'title': 'Home', 'uri': 'https://example.test/', 'dateAdded': 2},
            ],
        }
        rows = build.flatten_bookmarks(tree)
        self.assertEqual(rows[0]['folder'], 'Work')
        self.assertEqual(rows[0]['url'], 'https://example.test/docs')
        self.assertEqual(rows[1]['folder'], '')


if __name__ == '__main__':
    unittest.main()

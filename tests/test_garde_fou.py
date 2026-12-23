import json
import pathlib
import re
import subprocess
import sys
import unittest

RACINE = pathlib.Path(__file__).resolve().parent.parent
HOOK = RACINE / ".claude/hooks/garde_fou.py"


def demande(outil, **args):
    r = subprocess.run([sys.executable, str(HOOK)], input=json.dumps({"tool_name": outil, "tool_input": args}),
                       capture_output=True, text=True, check=True)
    return bool(r.stdout) and json.loads(r.stdout)["hookSpecificOutput"]["permissionDecision"] == "ask"


class GardeFou(unittest.TestCase):
    def test_demande_accord(self):
        for outil, args in [
            ("mcp__Gmail__send_message", {}), ("mcp__Gmail__reply", {}), ("mcp__Gmail__forward", {}),
            ("mcp__claude_ai_Gmail__send_message", {}), ("mcp__Gmail__trash_thread", {}),
            ("mcp__Gmail__delete_draft", {}), ("mcp__Gmail__label_thread", {"labelIds": ["TRASH"]}),
            ("mcp__Google_Calendar__create_event", {"attendees": [{"email": "a@example.com"}]}),
            ("mcp__Google_Calendar__delete_event", {}), ("mcp__MyChatBot__send_one_off_message", {}),
            ("mcp__MyChatBot__immediate_outreach_create", {}), ("mcp__MyChatBot__build_assistant", {}),
            ("mcp__Sent__messages_send", {}), ("mcp__Shopify__graphql_mutation", {}),
            ("mcp__Supabase__apply_migration", {}),
            ("mcp__Supabase__execute_sql", {"query": "delete from nodes"}),
            ("mcp__Supabase__execute_sql", {"query": "select 1; drop table nodes"}),
            ("mcp__Supabase__execute_sql", {"query": "with x as (delete from nodes returning *) select * from x"}),
        ]:
            with self.subTest(outil=outil, args=args):
                self.assertTrue(demande(outil, **args))

    def test_laisse_passer(self):
        for outil, args in [
            ("mcp__Gmail__search_threads", {}), ("mcp__Gmail__create_draft", {}),
            ("mcp__Gmail__label_thread", {"labelIds": ["Label_1"]}),
            ("mcp__Google_Calendar__create_event", {"summary": "Révision : BM007"}),
            ("mcp__MyChatBot__list_chats", {}), ("mcp__Sent__messages_get", {}),
            ("mcp__Shopify__graphql_query", {}), ("mcp__Notion__notion-fetch", {}), ("Bash", {"command": "ls"}),
            ("mcp__Supabase__execute_sql", {"query": "select id, updated_at from nodes;"}),
        ]:
            with self.subTest(outil=outil, args=args):
                self.assertFalse(demande(outil, **args))

    def test_entree_illisible(self):
        r = subprocess.run([sys.executable, str(HOOK)], input="pas du json", capture_output=True, text=True)
        self.assertIn('"ask"', r.stdout)

    def test_agents_sans_outil_sensible(self):
        fichiers = list((RACINE / ".claude/agents").glob("*.md"))
        self.assertEqual(len(fichiers), 5)
        for f in fichiers:
            outils = re.search(r"^tools: (.+)$", f.read_text(), re.M).group(1).split(", ")
            for outil in outils:
                with self.subTest(agent=f.stem, outil=outil):
                    if outil.startswith("mcp__") and not outil.endswith("execute_sql"):
                        self.assertFalse(demande(outil))


if __name__ == "__main__":
    unittest.main()

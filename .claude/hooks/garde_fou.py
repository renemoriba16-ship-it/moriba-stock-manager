#!/usr/bin/env python3
"""Garde-fou PreToolUse : demande l'accord de l'utilisateur avant tout envoi,
suppression, publication ou modification sensible faits par un connecteur."""
import json
import re
import sys

LECTURE = re.compile(r"^(get|list|search|read|fetch|find|lookup|count|describe|inspect|query|suggest)([_-]|$)")
LIBRES = {
    "gmail": {"create_draft", "update_draft", "create_label", "label_thread", "label_message", "download_gmail_attachment"},
    "calendar": {"create_event"},
    "supabase": {"execute_sql"},
    "mychatbot": {"test_chat_start", "test_chat_send", "test_chat_end", "propose_assistant_setup",
                  "propose_instructions_update", "immediate_outreach_preview_audience"},
    "sent": set(),
    "shopify": {"graphql_query", "graphql_schema", "store_info", "use_skill"},
}
SQL_ECRITURE = re.compile(
    r"\b(insert|update|delete|drop|alter|create|truncate|grant|revoke|merge|copy|call|do|execute|into|set|reset|"
    r"nextval|setval|lo_\w+|pg_\w+|dblink\w*|vault|net|http\w*)\b", re.I)


def motif(tool, args):
    """Renvoie la raison de demander l'accord, ou None si rien à demander."""
    if not tool.startswith("mcp__"):
        return None
    _, serveur, action = (tool.split("__", 2) + ["", ""])[:3]
    serveur = serveur.lower()
    famille = next((f for f in LIBRES if f in serveur), None)
    if famille is None:
        return None
    if famille == "supabase" and action == "execute_sql":
        sql = str(args.get("query", "")).strip()
        lecture = re.match(r"(select|with)\b", sql, re.I) and ";" not in sql.rstrip("; \n")
        return None if lecture and not SQL_ECRITURE.search(sql) else "requête qui peut modifier la base"
    if famille == "sent" and re.search(r"_(get|list|summary|lookup|status)(_|$)|^dashboard_", action):
        return None
    if famille == "calendar" and action == "create_event":
        invites = args.get("attendees") or args.get("attendeeEmails")
        return "invitation envoyée à d'autres personnes" if invites else None
    if famille == "gmail" and action in ("label_thread", "label_message"):
        if re.search(r'"(TRASH|SPAM)"', json.dumps(args)):
            return "mail mis à la corbeille ou en spam"
        return None
    if action in LIBRES[famille] or LECTURE.match(action):
        return None
    return f"action « {action} » sur {famille}"


def main():
    try:
        appel = json.load(sys.stdin)
        raison = motif(appel.get("tool_name", ""), appel.get("tool_input") or {})
    except Exception as err:  # en cas de doute, on demande
        raison = f"appel illisible ({type(err).__name__})"
    if raison:
        json.dump({"hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "ask",
            "permissionDecisionReason": f"Équipe IA - ton accord est nécessaire : {raison}.",
        }}, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()

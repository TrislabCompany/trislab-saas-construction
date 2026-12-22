---
name: module-link
description: Connect one module to another without sharing its data - keep the other module's id and only the few fields this module needs, and keep them current from events. Use when a screen, an entity or a mock shows data that belongs to another module (a quote's customer, a site's workers, an invoice's quote).
argument-hint: "[consumer module] [provider module]"
metadata:
  owner: project
---

# module-link

A pointer, so that Claude Code lists this skill: it finds skills only in `.claude/skills/`. Read [.agents/skills/module-link/SKILL.md](../../../.agents/skills/module-link/SKILL.md) and follow it exactly. That file is the skill; edit it, not this one, and keep the front matter of both the same (`AgentFilesTests` in `src/Tests/Architecture.Tests` checks it).

# OpenCode skill discovery: what it depends on, and how to restore it

Written 2026-12-07 after a skills audit found the handover's skills were not loading.

## What OpenCode 1.19.6 reads

Project sources: `.opencode/skills`, `.claude/skills`, `.agents/skills` (searched from the
working directory upwards). Global sources: `~/.config/opencode/skills`, `~/.claude/skills`,
`~/.agents/skills`. Extra directories can be listed in the `skills` array of
`~/.config/opencode/opencode.jsonc`.

Repo-root `skills/` is **not** a source. A `SKILL.md` without frontmatter, or with invalid
YAML in its frontmatter, is dropped silently with no error.

## What discovery in this clone depends on

1. `.opencode/skills/` — six relative symlinks to the repo's own skills. This directory is
   untracked on `main`; here it exists only as working-tree state.
2. Three corrected `SKILL.md` files, also uncommitted against `main`:
   `.agents/skills/hv-system-auditor/SKILL.md`, `skills/hotelsvendors-deploy/SKILL.md`,
   `skills/hotelsvendors-b2b-procurement/SKILL.md`.

Both live on branch `skills/opencode-discovery-20261207` (tip `bd0988d9`). A
`git reset --hard`, `git checkout .` or `git stash` in this clone removes them and takes
discovery back to 163 skills.

## Restore after a reset, or in a clone that has none of this

From `/home/ocagent/work/hv`:

    git fetch origin
    git checkout origin/skills/opencode-discovery-20261207 -- \
      .opencode/skills \
      .agents/skills/hv-system-auditor/SKILL.md \
      skills/hotelsvendors-deploy/SKILL.md \
      skills/hotelsvendors-b2b-procurement/SKILL.md

For a fresh clone, checking out the branch gives all of it at once:
`git checkout skills/opencode-discovery-20261207`.

## Verify

    cd /home/ocagent/work/hv
    opencode debug skill | python3 -c "import json,sys; d=json.load(sys.stdin); print('total', len(d)); print('\n'.join(sorted(x['name'] for x in d if '/work/hv/' in (x.get('location') or ''))))"

Expect `total 218` and these six from the repo: frontend-design,
hotelsvendors-b2b-procurement, hotelsvendors-deploy, hv-project-memory, hv-system-auditor,
hv-visual-design-system.

If the total drops, the repo side is not the only input: `~/.config/opencode/opencode.jsonc`
must keep `"skills": ["/home/ocagent/skillsrc/marketingskills/skills"]`, and the global sets
(`~/.config/opencode/skills`, `~/.claude/skills`, `~/.agents/skills`, 283 agency agents in
`~/.config/opencode/agents`) must still be present.

`opencode run "List the HotelsVendors-specific skills you can see here"` in the repo is the
end-to-end check that a real session sees them, not just the CLI listing.

# shared-prompt-cache — Tasks

## 1. Adapter

- [x] 1.1 `apps/api`: mark the system block with an ephemeral breakpoint; update the comment.
- [x] 1.2 `apps/api`: adapter spec — system and last block marked; declared boundary marked too.

## 2. Prompts

- [x] 2.1 `libs/agents`: remove the output-shape sentences from `WRITER_SYSTEM` and
      `COVER_LETTER_SYSTEM`.

## 3. Verify

- [x] 3.1 `nx run-many -t test,lint,typecheck` for `agents`, `api`.
- [x] 3.2 Live: two `gap_analyst` calls for different candidates; the second read 1,676 tokens
      from cache and wrote 293 (the first wrote 1,956).

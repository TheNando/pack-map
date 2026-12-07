# vendor/llms/

Third-party documentation snapshots in the [llms.txt](https://llmstxt.org)
format. They're here so agents can look up library APIs offline.

- **Don't edit them.** Replace a file wholesale to refresh it.
- **Search them, don't read them whole.** The Bun file alone is about 2 MB.
- **They may lag the installed versions.** Check `bun --version` and `package.json`.

| File | Contents | Upstream | Snapshot |
| --- | --- | --- | --- |
| `bun.llms-full.txt` | Full Bun docs: `Bun.serve`, `Bun.build`, `bun:sqlite`, `bun:test`, `Bun.Glob`, … One `# Title` + `Source:` URL per page | https://bun.com/llms-full.txt | 2026-05-07 |
| `shadcn.llms.txt` | shadcn/ui docs index: one link per component and guide (not full text) | https://ui.shadcn.com/llms.txt | 2026-05-07 |

The snapshot date is the date of the commit that added each file. The upstream
URLs are the standard llms.txt locations for each site; check them before you
refresh.

## Searching

```bash
grep -n "^# " vendor/llms/bun.llms-full.txt | grep -i sqlite   # list page titles
grep -n "Source: .*sqlite" vendor/llms/bun.llms-full.txt       # find a page by URL
grep -n -i "dropdown" vendor/llms/shadcn.llms.txt              # find a component's doc link
```

## Refreshing

```bash
curl -fsSL https://bun.com/llms-full.txt -o vendor/llms/bun.llms-full.txt
curl -fsSL https://ui.shadcn.com/llms.txt -o vendor/llms/shadcn.llms.txt
```

Then update the Snapshot column above.

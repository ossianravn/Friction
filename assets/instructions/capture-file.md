Write the note to a new file outside the repository, such as your session scratchpad, with your file-writing tool. Never pass it through the shell: heredocs, `echo` and quoted arguments break on quotes, backticks, `$` and non-ASCII letters. Then feed that file to Friction as standard input.

```sh
friction add --stdin --source {{SOURCE}} < "<note file>"
```

PowerShell has no `<` redirection, so pipe the file instead:

```powershell
$OutputEncoding = [System.Text.UTF8Encoding]::new($false); Get-Content -Raw -Encoding utf8 "<note file>" | friction add --stdin --source {{SOURCE}}
```

The note file holds one note:

```text
[repo|rules|tool|unknown] <what you were doing -> what happened and what it cost -> workaround or suspected prevention -> solution if obvious -> anything else relevant>
```

# Security

## Reporting a problem

Please don't open a public issue for a security problem. [Report it privately](https://github.com/reynolds-uk/ai-playbook/security/advisories/new) instead: on this repository's **Security** tab, choose **Report a vulnerability**. Say what you found, how to reproduce it and what it could let someone do.

## Which version is looked after

Only the newest one. `npx how-i-run-it@latest` runs the newest software, and `claude plugin update ai-playbook@ai-playbook` fetches the newest plugin.

## What matters most here

- A way for another website, or another computer, to reach the window that `npx how-i-run-it` opens, or to read or change what's in it.
- Anything you type leaving your computer.
- A way for an assistant to record a decision without a person's name and reason.
- A file in the playbook folder that makes the software run code, or write outside that folder.

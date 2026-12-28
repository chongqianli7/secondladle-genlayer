# Second Ladle

**Social · GenLayer Studionet** · [Contract](contracts/main.py) · [Recorded transactions](evidence.json) · [Tests](test_rules.py)

A cook splits prepared leftovers among other cooks. Each branch can become a different dish. Credit reaches every distinct contributor along a branch only when someone actually describes serving it. There is no moderator with the power to award the entire table to a friend.

## Cook together

1. Expand **Start a table**. Name a prepared dish, choose 2–12 portions and an unused table number (1–9999). Try five portions of carrot rice.
2. Share the resulting URL or switch from Cook A to Cook B. Choose the rice and take three portions. Write “I blended the leftover carrot rice with broth into soup for the next cook.”
3. A third cook can choose that soup and write “I filled bread rolls with the thick soup and served them immediately.” Taking three credits each ancestor once for three portions. The other two portions of rice remain available to a separate branch.

## Accounting and review

`set_table(number, dish, portions)` starts the root. Anyone except the immediate parent author may call `remix(key, revision, parent, portions, recipe)`. Use the number of existing remixes for revision and a zero-based node index for parent. Refresh on a stale revision. A branch can use each technique class once (bind, blend, fill, bake, other). A table holds up to 16 remixes.

Validators distinguish using a substantial share of the supplied prepared dish from a fresh copy, a garnish or mere reheating. They agree on use, technique and pass versus serve. These determine whether a debit can occur, whether a branch stays open and who earns credit. A central editor would otherwise have discretion over attribution. The signed quantity is authoritative. Served plus remaining portions always equals the root supply. Credits are acknowledgements and can exceed that supply.

This is a public writing collaboration. It cannot verify physical cooking, nutritional claims, food safety or one-person-one-wallet identity. A broad OTHER classification can preclude a later technique on the same branch.

## Run locally

Use Node.js 22, npm and Python 3. From the repository root run `npm ci` followed by `npm start`. Open http://127.0.0.1:4271/ in the same browser tab. The app reads the public record below on startup. Create your own to write from scratch. Each numbered record has a shareable URL fragment.

The selector creates disposable signing accounts in tab session storage. Never fund them or enter secrets. Closing the tab can lose access. The browser estimates fees, submits to Studionet, persists the pending hash locally, waits for a decision and refreshes accepted state. Use **Check transaction** after a timeout. Stopping tracking cannot cancel a submitted write. Refresh before retrying. Accepted state may change before finalization.

## Check the deployment

- Contract `0x886a7844c6019E360b2C4a25593fBEBeAbb3e7A2`
- Example key `0xed3f9f3ec68b7da37ce6363def12583a17e51fb7/1`
- Deployment `0xa6c6d7145f5e7ef9cdadb9b19a31a94368e8030288a9876e6f94355dc2ab48dd`

Call `inspect_record(key)` and parse its JSON string. A missing record returns `{}`. Keys use the lowercase creator address, a slash and the decimal record number. [Evidence](evidence.json) includes the exact arguments, senders, finalized transaction hashes and successive example states at capture time. The three-portion soup branch and two-portion patty branch serve all five portions. The root cook receives five credits and the other cooks receive three, three and two.

## Consensus and tests

Each validator reads the untrusted prose and must supply an exact excerpt of at least four characters. The contract checks the excerpt locally and projects the reading onto ordered categorical fields before strict equality. Different excerpts can agree. A malformed reading or lack of agreement cannot authorize a fallback write. An excerpt checks provenance only. Models can still misinterpret ambiguity or follow adversarial wording. No external facts are verified.

Run `python -m unittest -v` with Python 3.11 or newer. The tests load the actual contract with an in-memory storage and VM substitute. Fixture readings isolate deterministic rules and failure paths. They do not simulate validator agreement. The recorded network executions are separate.

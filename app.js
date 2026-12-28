import {
  createClient,
  createAccount,
  generatePrivateKey,
  isSuccessful,
} from "genlayer-js";
import { studionet } from "genlayer-js/chains";
const $ = (id) => document.getElementById(id);
const address = "0x886a7844c6019E360b2C4a25593fBEBeAbb3e7A2";
const sample = "0xed3f9f3ec68b7da37ce6363def12583a17e51fb7/1";
const store = (key) => address + ":" + key;
let client, me, state, key;
function session() {
  const slot = store($("role").value);
  const secret = sessionStorage.getItem(slot) || generatePrivateKey();
  sessionStorage.setItem(slot, secret);
  const account = createAccount(secret);
  me = account.address.toLowerCase();
  client = createClient({ chain: studionet, account });
  $("wallet").textContent = me;
  render();
}
function show(msg) {
  $("status").textContent = msg;
}
function busy(value) {
  document
    .querySelectorAll("button,input,textarea,select")
    .forEach((x) => (x.disabled = value));
}
async function run(fn) {
  busy(true);
  try {
    await fn();
  } catch (err) {
    show(String(err.shortMessage || err.message || err).slice(0, 350));
  } finally {
    busy(false);
    render();
  }
}
async function load(id) {
  id = id.trim().toLowerCase();
  if (!/^0x[a-f0-9]{40}[/][1-9][0-9]{0,3}$/.test(id))
    throw Error("Use an address followed by /number");
  show("Reading accepted state…");
  const result = JSON.parse(
    await client.readContract({
      address,
      functionName: "inspect_record",
      args: [id],
      stateStatus: "accepted",
    }),
  );
  if (!Object.keys(result).length)
    throw Error(
      "Record unavailable. Check the key or refresh after consensus.",
    );
  state = result;
  key = id;
  $("key").value = id;
  location.hash = id;
  show("Accepted state loaded • " + id);
}
function pending() {
  return JSON.parse(localStorage.getItem(store("pending")) || "null");
}
async function receipt() {
  const { hash, id } = pending();
  show("Waiting for validators…");
  $("hash").textContent = hash;
  const r = await client.waitForTransactionReceipt({
    hash,
    waitUntil: "decided",
    interval: 3000,
    retries: 90,
  });
  const status = r.status_name || r.statusName || r.status;
  if (!isSuccessful(r)) {
    if (["ACCEPTED", "FINALIZED", "UNDETERMINED", "CANCELED"].includes(status))
      localStorage.removeItem(store("pending"));
    throw Error(
      status +
        " • " +
        (r.txExecutionResultName || "No decision") +
        " • Check the rules and refresh before retrying.",
    );
  }
  show(status + " • Reading state…");
  await load(id);
  localStorage.removeItem(store("pending"));
  $("line").value = "";
  show(status + " • Transaction succeeded • " + id);
}
async function send(id, functionName, args) {
  if (pending()) return receipt();
  $("status").scrollIntoView({ block: "center" });
  show("Estimating testnet fees…");
  const fees = await client.estimateTransactionFees({
    leaderTimeunitsAllocation: 180n,
    validatorTimeunitsAllocation: 180n,
  });
  show("Submitting to Studionet…");
  const hash = await client.writeContract({
    address,
    functionName,
    args,
    fees,
  });
  localStorage.setItem(store("pending"), JSON.stringify({ hash, id }));
  await receipt();
}
function number(id, max = 9999) {
  const n = Number($(id).value);
  if (!Number.isInteger(n) || n < 1 || n > max)
    throw Error("Choose a whole number between 1 and " + max);
  return n;
}
function prose() {
  const line = $("line").value.trim();
  if (line.length < 8 || line.length > 360)
    throw Error("Write 8–360 characters.");
  return line;
}
function block(tag, parent, msg) {
  const item = document.createElement(tag);
  item.textContent = msg;
  $(parent).append(item);
  return item;
}
function render() {
  $("resume").hidden = $("forget").hidden = !pending();
  $("create").disabled = !!pending();
  $("act").disabled = !!pending() || !state;
  paint();
}
$("role").onchange = session;
$("load").onclick = () => run(() => load($("key").value));
$("example").onclick = () => run(() => load(sample));
$("forget").onclick = () => {
  if (
    !confirm(
      "Stop tracking this hash? This does not cancel the transaction. Save the hash and refresh the record before submitting again.",
    )
  )
    return;
  localStorage.removeItem(store("pending"));
  show("Tracking stopped. Check the record before writing.");
  render();
};
$("resume").onclick = () => run(receipt);
$("num").value = Math.floor(1 + Math.random() * 9999);
session();
$("key").value = location.hash.slice(1) || sample;
if (pending()) $("hash").textContent = pending().hash;
run(() => (pending() ? receipt() : load($("key").value)));
function paint() {
  $("tree").replaceChildren();
  $("parent").replaceChildren();
  $("served").textContent = state?.served ?? "–";
  $("left").textContent =
    state?.nodes.reduce((sum, n) => sum + n.left, 0) ?? "–";
  for (const [i, n] of (state?.nodes || []).entries()) {
    const article = block("article", "tree", "");
    const head = document.createElement("small");
    head.textContent =
      "#" +
      i +
      "  " +
      n.method +
      (i ? "  ← #" + n.parent : "") +
      "   /   " +
      n.left +
      " left";
    const body = document.createElement("p");
    body.textContent = n.dish;
    const by = document.createElement("small");
    by.textContent = "By " + n.author.slice(0, 10) + "…" + n.author.slice(-4);
    article.append(head, body, by);
    if (n.left && me !== n.author)
      $("parent").add(new Option("#" + i + " • " + n.dish.slice(0, 30), i));
  }
  $("credit").replaceChildren();
  for (const [cook, points] of Object.entries(state?.credit || {}))
    block(
      "p",
      "credit",
      cook.slice(0, 12) + "…" + cook.slice(-4) + "  ·  " + points + " credits",
    );
  $("act").disabled ||=
    !$("parent").options.length || state?.nodes.length >= 17;
  $("hint").textContent =
    state?.nodes.length >= 17
      ? "Table full"
      : $("parent").options.length
        ? "Pick a dish by another cook."
        : "No eligible dish. Check portions or switch cooks.";
}
$("create").onclick = () =>
  run(() => {
    const dish = $("dish").value.trim(),
      size = number("size", 12);
    if (dish.length < 5 || size < 2)
      throw Error("Name the dish and start with at least two portions.");
    return send(me + "/" + number("num"), "set_table", [
      number("num"),
      dish,
      size,
    ]);
  });
$("act").onclick = () =>
  run(() => {
    const i = Number($("parent").value);
    return send(key, "remix", [
      key,
      state.nodes.length - 1,
      i,
      number("take", state.nodes[i].left),
      prose(),
    ]);
  });

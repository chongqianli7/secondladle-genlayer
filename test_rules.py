"""Exercise contract code in memory. Consensus readings are explicit fixtures."""
import json
import sys
import unittest
from types import SimpleNamespace
from unittest.mock import patch

vm = SimpleNamespace(Contract=object, vm=SimpleNamespace(UserError=ValueError),
                     public=SimpleNamespace(view=lambda f: f, write=lambda f: f),
                     message=SimpleNamespace(sender_address="alice"),
                     eq_principle=SimpleNamespace(strict_eq=lambda fn: fn()),
                     nondet=SimpleNamespace(exec_prompt=lambda prompt: "{}"))
with patch.dict(sys.modules, genlayer=SimpleNamespace(gl=vm, TreeMap=dict)):
    from contracts import main


class Rules(unittest.TestCase):
    def setUp(self):
        vm.message.sender_address = "alice"
        self.c = main.SecondLadle()
        self.c.records = {}
        self.key = "alice/1"

    def state(self):
        return json.loads(self.c.inspect_record(self.key))

    def test_unanchored_output(self):
        with patch.object(vm.nondet, "exec_prompt", return_value='{"quote":"fabricated"}'):
            with self.assertRaises(ValueError):
                main.read_facts("policy", {}, "original content", {})

    def test_pass_and_serve(self):
        self.c.set_table(1, "roast carrots", 5)
        vm.message.sender_address = "bob"
        with patch.object(main, "read_facts", return_value=("WHOLE","BLEND","PASS")):
            self.c.remix(self.key, 0, 0, 3, "soup")
            vm.message.sender_address = "carol"
            with self.assertRaises(ValueError):
                self.c.remix(self.key, 1, 1, 3, "blend again")
        self.assertEqual(self.state()["credit"], {})
        with patch.object(main, "read_facts", return_value=("WHOLE","FILL","SERVE")):
            self.c.remix(self.key, 1, 1, 2, "filled rolls")
        table = self.state()
        self.assertEqual(sum(n["left"] for n in table["nodes"]) + table["served"], 5)
        self.assertEqual(table["credit"], {"alice":2, "bob":2, "carol":2})

    def test_author_and_limits(self):
        self.c.set_table(1, "tomato sauce", 4)
        with self.assertRaises(ValueError):
            self.c.remix(self.key, 0, 0, 1, "self")
        vm.message.sender_address = "bob"
        for rev, qty in [(1,1),(0,5),(0,0)]:
            with self.assertRaises(ValueError):
                self.c.remix(self.key, rev, 0, qty, "invalid")
        self.assertEqual(self.state()["nodes"][0]["left"], 4)

    def test_garnish_rejected(self):
        self.c.set_table(1, "boiled rice", 4)
        vm.message.sender_address = "bob"
        with patch.object(main, "read_facts", return_value=("PART","BAKE","SERVE")):
            with self.assertRaises(ValueError):
                self.c.remix(self.key, 0, 0, 1, "garnish")

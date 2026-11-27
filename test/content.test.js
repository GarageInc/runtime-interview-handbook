import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const ids = new Set();
for (const track of ["dotnet", "rust"]) {
  test(
    track + " содержит полные карточки с уникальными идентификаторами",
    async () => {
      const cards = JSON.parse(
        await readFile(new URL("../data/" + track + ".json", import.meta.url)),
      );
      const questions = new Set();
      assert.ok(cards.length >= 50);
      for (const card of cards) {
        for (const field of ["id", "topic", "q", "a", "follow", "source"]) {
          assert.ok(
            typeof card[field] === "string" && card[field].trim(),
            card.id + " / " + field,
          );
        }
        assert.ok(["База", "Практика", "Глубже"].includes(card.level), card.id);
        assert.equal(new URL(card.source).protocol, "https:");
        assert.ok(!ids.has(card.id) && !questions.has(card.q), card.id);
        ids.add(card.id);
        questions.add(card.q);
      }
    },
  );
}

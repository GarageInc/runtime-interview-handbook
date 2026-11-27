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
      const route = cards
        .filter((card) => card.interviewOrder)
        .map((card) => card.interviewOrder)
        .sort((a, b) => a - b);
      assert.deepEqual(route, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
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
        assert.ok(Array.isArray(card.steps) && card.steps.length >= 3, card.id);
        assert.ok(
          card.steps.every((step) => typeof step === "string" && step.trim()),
          card.id,
        );
        assert.equal(new Set(card.steps).size, card.steps.length, card.id);
        assert.equal(new URL(card.source).protocol, "https:");
        assert.ok(!ids.has(card.id) && !questions.has(card.q), card.id);
        ids.add(card.id);
        questions.add(card.q);
      }
    },
  );
}

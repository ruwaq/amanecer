import { db } from "@amanecer/db/client";

// Must mock shared-utils before importing the service
jest.mock("@amanecer/shared-utils", () => ({
  ulid: jest.fn(() => "test-ulid-001"),
}));

import {
  createConversation,
  addMessage,
  getConversations,
  getMessages,
  localCoachResponse,
} from "../coachService";

const mockedDb = db as jest.Mocked<typeof db>;

// Helper to build a chainable mock that resolves to a given value
function mockChain(resolveValue: unknown = []) {
  const chain: Record<string, jest.Mock> = {};
  chain.from = jest.fn(() => chain);
  chain.where = jest.fn(() => chain);
  chain.orderBy = jest.fn(() => Promise.resolve(resolveValue));
  chain.limit = jest.fn(() => Promise.resolve(resolveValue));
  chain.values = jest.fn(() => Promise.resolve());
  chain.set = jest.fn(() => chain);
  return chain;
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("coachService", () => {
  // ── DB Operations ──────────────────────────────────

  describe("createConversation()", () => {
    it("inserts a conversation with ULID and returns the id", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const result = await createConversation("local", "general");

      expect(result).toBe("test-ulid-001");
      expect(mockedDb.insert).toHaveBeenCalled();
      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "test-ulid-001",
          userId: "local",
          topic: "general",
        }),
      );
    });

    it("sets createdAt and updatedAt to current time", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const before = new Date();
      await createConversation("local", "sleep");
      const after = new Date();

      const callArgs = (insertChain.values as jest.Mock).mock
        .calls[0]![0] as Record<string, unknown>;
      const createdAt = callArgs.createdAt as Date;
      const updatedAt = callArgs.updatedAt as Date;

      expect(createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
      expect(updatedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(updatedAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });

    it("accepts all valid topic types", async () => {
      const topics = [
        "sleep",
        "affirmation",
        "gratitude",
        "general",
      ] as const;

      for (const topic of topics) {
        const insertChain = mockChain();
        mockedDb.insert.mockReturnValue(insertChain as never);

        const result = await createConversation("local", topic);

        expect(result).toBe("test-ulid-001");
        expect(insertChain.values).toHaveBeenCalledWith(
          expect.objectContaining({ topic }),
        );
      }
    });
  });

  describe("addMessage()", () => {
    it("inserts a message and returns its id", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const result = await addMessage("conv-1", "user", "Hola!");

      expect(result).toBe("test-ulid-001");
      expect(mockedDb.insert).toHaveBeenCalled();
      expect(insertChain.values).toHaveBeenCalledWith(
        expect.objectContaining({
          id: "test-ulid-001",
          conversationId: "conv-1",
          role: "user",
          content: "Hola!",
        }),
      );
    });

    it("updates the conversation updatedAt timestamp", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      await addMessage("conv-1", "assistant", "Hola, como estas?");

      expect(mockedDb.update).toHaveBeenCalled();
      expect(updateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({
          updatedAt: expect.any(Date),
        }),
      );
      expect(updateChain.where).toHaveBeenCalled();
    });

    it("handles both user and assistant roles", async () => {
      for (const role of ["user", "assistant"] as const) {
        const insertChain = mockChain();
        mockedDb.insert.mockReturnValue(insertChain as never);

        const updateChain = mockChain();
        mockedDb.update.mockReturnValue(updateChain as never);

        await addMessage("conv-1", role, "test message");

        expect(insertChain.values).toHaveBeenCalledWith(
          expect.objectContaining({ role }),
        );
      }
    });

    it("sets createdAt on the message", async () => {
      const insertChain = mockChain();
      mockedDb.insert.mockReturnValue(insertChain as never);

      const updateChain = mockChain();
      mockedDb.update.mockReturnValue(updateChain as never);

      const before = new Date();
      await addMessage("conv-1", "user", "test");
      const after = new Date();

      const callArgs = (insertChain.values as jest.Mock).mock
        .calls[0]![0] as Record<string, unknown>;
      const createdAt = callArgs.createdAt as Date;

      expect(createdAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
      expect(createdAt.getTime()).toBeLessThanOrEqual(after.getTime());
    });
  });

  describe("getConversations()", () => {
    it("returns conversations ordered by updatedAt desc", async () => {
      const conversations = [
        { id: "c1", userId: "local", topic: "general", updatedAt: new Date("2026-03-26") },
        { id: "c2", userId: "local", topic: "sleep", updatedAt: new Date("2026-03-25") },
      ];
      const chain = mockChain(conversations);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getConversations("local");

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(conversations[0]);
      expect(mockedDb.select).toHaveBeenCalled();
      expect(chain.from).toHaveBeenCalled();
      expect(chain.where).toHaveBeenCalled();
      expect(chain.orderBy).toHaveBeenCalled();
    });

    it("returns empty array when no conversations exist", async () => {
      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getConversations("local");

      expect(result).toEqual([]);
    });

    it("filters by userId", async () => {
      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      await getConversations("user-123");

      expect(chain.where).toHaveBeenCalled();
    });
  });

  describe("getMessages()", () => {
    it("returns messages ordered by createdAt asc", async () => {
      const messages = [
        { id: "m1", conversationId: "c1", role: "user", content: "Hola", createdAt: new Date("2026-03-26T10:00:00") },
        { id: "m2", conversationId: "c1", role: "assistant", content: "Hola!", createdAt: new Date("2026-03-26T10:00:01") },
      ];
      const chain = mockChain(messages);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getMessages("c1");

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual(messages[0]);
      expect(mockedDb.select).toHaveBeenCalled();
      expect(chain.from).toHaveBeenCalled();
      expect(chain.where).toHaveBeenCalled();
      expect(chain.orderBy).toHaveBeenCalled();
    });

    it("returns empty array when no messages exist", async () => {
      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      const result = await getMessages("nonexistent-conv");

      expect(result).toEqual([]);
    });

    it("filters by conversationId", async () => {
      const chain = mockChain([]);
      mockedDb.select.mockReturnValue(chain as never);

      await getMessages("conv-xyz");

      expect(chain.where).toHaveBeenCalled();
    });
  });

  // ── Local Coach Response (pure function) ───────────

  describe("localCoachResponse()", () => {
    // Seed random to get deterministic results for response selection
    beforeEach(() => {
      jest.spyOn(Math, "random").mockReturnValue(0);
    });

    afterEach(() => {
      jest.spyOn(Math, "random").mockRestore();
    });

    it("returns a greeting response for 'hola'", () => {
      const result = localCoachResponse("hola");

      expect(result).toContain("Hola");
    });

    it("returns a greeting response for 'buenas noches'", () => {
      const result = localCoachResponse("buenas noches");

      expect(result).toContain("Hola");
    });

    it("matches sleep keywords like 'dormir'", () => {
      const result = localCoachResponse("no puedo dormir bien");

      // Sleep responses mention sueno/descanso related content
      expect(result).toMatch(/sueno|descanso|dormir|respiracion/i);
    });

    it("matches stress keywords like 'ansiedad'", () => {
      const result = localCoachResponse("tengo mucha ansiedad");

      expect(result).toMatch(/estres|respiracion|presente/i);
    });

    it("matches gratitude keywords", () => {
      const result = localCoachResponse("quiero practicar gratitud");

      expect(result).toMatch(/gratitud|agradecido|ejercicio/i);
    });

    it("normalizes accents for matching (estrés → estres)", () => {
      const result = localCoachResponse("tengo mucho estrés");

      // Should match stress rule despite the accent
      expect(result).toMatch(/estres|respiracion|presente|cortisol/i);
    });

    it("normalizes accents for sueño → sueno", () => {
      const result = localCoachResponse("tengo mucho sueño");

      expect(result).toMatch(/sueno|descanso|dormir|respiracion/i);
    });

    it("is case insensitive", () => {
      const result = localCoachResponse("HOLA AMIGO");

      expect(result).toContain("Hola");
    });

    it("returns default response when no keywords match", () => {
      const result = localCoachResponse("xyz abc 123");

      // Default responses mention available topics
      expect(result).toMatch(/sueno|estres|gratitud|meditar/i);
    });

    it("matches the first rule when multiple keywords match", () => {
      // "hola" matches greeting (first rule), "dormir" matches sleep (second rule)
      // Should match greeting since it comes first in RULES array
      const result = localCoachResponse("hola no puedo dormir");

      expect(result).toContain("Hola");
    });

    it("matches meditation keywords", () => {
      const result = localCoachResponse("quiero aprender a meditar");

      expect(result).toMatch(/meditacion|mindfulness|respiracion|presente/i);
    });

    it("matches sadness keywords", () => {
      const result = localCoachResponse("me siento muy triste hoy");

      expect(result).toMatch(/emociones|sentir|profesional|valida/i);
    });
  });
});


import { loginMember } from "./login";
import { API_BASE_URL } from "../config/api";

describe("loginMember API error handling", () => {
  const originalFetch = global.fetch;

  const member = {
    memberEmail: "test@example.com",
    memberPassword: "test123!@#",
  };

  const createResponse = (
    status,
    body,
    contentType = "application/json"
  ) => ({
    status,
    ok: status >= 200 && status < 300,
    headers: {
      get: jest.fn().mockReturnValue(contentType),
    },
    json: jest.fn().mockResolvedValue(body),
  });

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("returns successful login data", async () => {
    const body = {
      message: "로그인 성공",
      data: {
        memberEmail: member.memberEmail,
      },
    };

    global.fetch.mockResolvedValue(
      createResponse(200, body)
    );

    await expect(loginMember(member)).resolves.toEqual(body);

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(member),
      }
    );
  });

  it("accepts an unwrapped member object", async () => {
    const body = {
      memberEmail: member.memberEmail,
    };

    global.fetch.mockResolvedValue(
      createResponse(200, body)
    );

    await expect(loginMember(member)).resolves.toEqual(body);
  });

  it("preserves the server authentication error message", async () => {
    global.fetch.mockResolvedValue(
      createResponse(401, {
        message: "비밀번호가 일치하지 않습니다.",
      })
    );

    await expect(loginMember(member)).rejects.toThrow(
      "비밀번호가 일치하지 않습니다."
    );
  });

  it("uses a fallback message for authentication errors", async () => {
    global.fetch.mockResolvedValue(
      createResponse(401, {})
    );

    await expect(loginMember(member)).rejects.toThrow(
      "이메일 또는 비밀번호가 올바르지 않습니다."
    );
  });

  it("handles validation message arrays", async () => {
    global.fetch.mockResolvedValue(
      createResponse(400, {
        message: ["이메일 오류", "비밀번호 오류"],
      })
    );

    await expect(loginMember(member)).rejects.toThrow(
      "이메일 오류, 비밀번호 오류"
    );
  });

  it.each([500, 502, 503])(
    "handles HTTP %s without parsing HTML",
    async (status) => {
      const response = createResponse(
        status,
        "<html>Server Error</html>",
        "text/html"
      );

      global.fetch.mockResolvedValue(response);

      await expect(loginMember(member)).rejects.toThrow(
        "서버에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해 주세요."
      );

      expect(response.json).not.toHaveBeenCalled();
    }
  );

  it("handles HTTP 429", async () => {
    global.fetch.mockResolvedValue(
      createResponse(429, {})
    );

    await expect(loginMember(member)).rejects.toThrow(
      "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요."
    );
  });

  it("handles network connection failures", async () => {
    global.fetch.mockRejectedValue(
      new TypeError("Failed to fetch")
    );

    await expect(loginMember(member)).rejects.toThrow(
      "서버에 연결할 수 없습니다. 네트워크 연결을 확인해 주세요."
    );
  });

  it("handles malformed JSON", async () => {
    const response = createResponse(200, null);

    response.json.mockRejectedValue(
      new SyntaxError("Unexpected token")
    );

    global.fetch.mockResolvedValue(response);

    await expect(loginMember(member)).rejects.toThrow(
      "서버 응답을 처리할 수 없습니다. 잠시 후 다시 시도해 주세요."
    );
  });

  it("rejects unexpected HTML responses", async () => {
    const response = createResponse(
      200,
      "<html>Unexpected page</html>",
      "text/html"
    );

    global.fetch.mockResolvedValue(response);

    await expect(loginMember(member)).rejects.toThrow(
      "서버 응답을 처리할 수 없습니다. 잠시 후 다시 시도해 주세요."
    );

    expect(response.json).not.toHaveBeenCalled();
  });

  it.each([null, {}, { data: null }])(
    "rejects invalid successful response: %j",
    async (body) => {
      global.fetch.mockResolvedValue(
        createResponse(200, body)
      );

      await expect(loginMember(member)).rejects.toThrow(
        "서버 응답을 처리할 수 없습니다. 잠시 후 다시 시도해 주세요."
      );
    }
  );
});

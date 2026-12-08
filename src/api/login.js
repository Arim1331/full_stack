
import { API_BASE_URL } from "../config/api";

const SERVER_ERROR =
  "서버에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.";

const NETWORK_ERROR =
  "서버에 연결할 수 없습니다. 네트워크 연결을 확인해 주세요.";

const RESPONSE_ERROR =
  "서버 응답을 처리할 수 없습니다. 잠시 후 다시 시도해 주세요.";

const LOGIN_ERROR =
  "이메일 또는 비밀번호가 올바르지 않습니다.";

const isValidObject = (value) =>
  value !== null &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.keys(value).length > 0;

export const loginMember = async (member) => {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(member),
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  if (response.status >= 500) {
    throw new Error(SERVER_ERROR);
  }

  if (response.status === 429) {
    throw new Error(
      "요청이 너무 많습니다. 잠시 후 다시 시도해 주세요."
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const mediaType = contentType.split(";")[0].trim().toLowerCase();

  const isJson =
    mediaType === "application/json" ||
    mediaType.endsWith("+json");

  let resData = null;

  if (isJson) {
    try {
      resData = await response.json();
    } catch {
      throw new Error(RESPONSE_ERROR);
    }
  }

  if (!response.ok) {
    const message = resData?.message;

    if (typeof message === "string" && message.trim()) {
      throw new Error(message);
    }

    if (Array.isArray(message) && message.length > 0) {
      throw new Error(message.join(", "));
    }

    if ([400, 401, 403].includes(response.status)) {
      throw new Error(LOGIN_ERROR);
    }

    throw new Error(RESPONSE_ERROR);
  }

  if (!isValidObject(resData)) {
    throw new Error(RESPONSE_ERROR);
  }

  if (
    Object.prototype.hasOwnProperty.call(resData, "data") &&
    !isValidObject(resData.data)
  ) {
    throw new Error(RESPONSE_ERROR);
  }

  return resData;
};

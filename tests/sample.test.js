import http from "k6/http";
import { check } from "k6";

export default function () {
  const url = "http://localhost:5000/api/auth/login";

  const payload = JSON.stringify({
    username: "admin",
    password: "123456789",
  });

  const params = {
    headers: {
      "Content-Type": "application/json",
    },
  };

  const res = http.post(url, payload, params);

  check(res, {
    "API hidup": (r) => r.status === 200,
    "response JSON": (r) => {
      try {
        JSON.parse(r.body);
        return true;
      } catch {
        return false;
      }
    },
  });
}

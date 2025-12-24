import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 20 },
    { duration: "1m", target: 20 },
    { duration: "30s", target: 0 },
  ],
};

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
    "status valid": (r) => r.status === 200 || r.status === 401,
    "respon < 800ms": (r) => r.timings.duration < 800,
  });

  sleep(1);
}

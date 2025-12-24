import http from "k6/http";

export const options = {
  stages: [
    { duration: "10s", target: 5 },
    { duration: "5s", target: 300 },   
    { duration: "10s", target: 300 },
    { duration: "5s", target: 5 },
    { duration: "10s", target: 0 },
  ],
};

export default function () {
  http.get("http://localhost:5000/api/auth/login");
}

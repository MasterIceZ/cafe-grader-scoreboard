import axios, { type AxiosInstance } from "axios";
import { wrapper } from "axios-cookiejar-support";
import { CookieJar } from "tough-cookie";

const client: AxiosInstance = wrapper(
  axios.create({
    jar: new CookieJar(),
    withCredentials: true,
    maxRedirects: 10,
    validateStatus: (s: number) => s < 500,
  })
);

export { client };

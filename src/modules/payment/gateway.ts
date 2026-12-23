import SSLCommerzPayment from "sslcommerz-lts";

// false = sandbox
export const gateway = () =>
  new SSLCommerzPayment(process.env.SSL_STORE_ID!, process.env.SSL_STORE_PASSWORD!, false);
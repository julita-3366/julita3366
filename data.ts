/*
 * DATA · where your agent's information comes from.
 * This file fetches the real BTC funding rate from Hyperliquid and the current BTC price from CoinGecko.
 * It returns a typed object with the funding info, price info and timestamps.
 * Errors from the APIs are turned into thrown exceptions with clear messages.
 */

export type FundingInfo = {
  coin: string;
  fundingRate: number; // as a decimal, e.g. 0.0005 for 0.05%
  premium: number;
  timestamp: string; // ISO string
};

export type PriceInfo = {
  coin: string;
  priceUsd: number;
  timestamp: string; // ISO string
};

export type Data = {
  request: string;
  fetchedAt: string;
  funding?: FundingInfo;
  price?: PriceInfo;
};

/**
 * Fetch the latest funding rate for the requested coin (currently only BTC is supported).
 * The Hyperliquid API returns numbers as strings, so we convert them to numbers.
 * If the API call fails or returns an unexpected shape, an error is thrown.
 */
export async function fetchFunding(): Promise<FundingInfo> {
  const url = "https://api.hyperliquid.xyz/info";
  const body = {
    type: "fundingHistory",
    coin: "BTC",
    // startTime far enough in the past to get the most recent entry; Hyperliquid returns hourly data.
    startTime: Date.now() - 24 * 60 * 60 * 1000,
  };

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Hyperliquid API request failed with status ${response.status}`);
  }

  const json = await response.json();
  if (!Array.isArray(json) || json.length === 0) {
    throw new Error("Hyperliquid fundingHistory returned no data");
  }

  const latest = json[json.length - 1];
  if (!latest || typeof latest.fundingRate !== "string" || typeof latest.time !== "number") {
    throw new Error("Unexpected funding data format from Hyperliquid");
  }

  return {
    coin: latest.coin ?? "BTC",
    fundingRate: parseFloat(latest.fundingRate),
    premium: parseFloat(latest.premium ?? "0"),
    timestamp: new Date(latest.time).toISOString(),
  };
}

/**
 * Fetch the current BTC price in USD from CoinGecko.
 * CoinGecko returns a simple JSON object; we validate the shape and convert the price to a number.
 * If the request fails or the data is missing, we throw a clear error.
 */
export async function fetchPrice(): Promise<PriceInfo> {
  const url = "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd";
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`CoinGecko API request failed with status ${response.status}`);
  }

  const json = await response.json();
  if (!json || typeof json.bitcoin?.usd !== "number") {
    throw new Error("Unexpected price data format from CoinGecko");
  }

  return {
    coin: "BTC",
    priceUsd: json.bitcoin.usd,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Main entry point used by the agent. It fetches both funding and price data.
 * If one source fails, the error is propagated so the agent can handle it.
 */
export async function fetchData(request: string): Promise<Data> {
  const funding = await fetchFunding();
  const price = await fetchPrice();

  return {
    request,
    fetchedAt: new Date().toISOString(),
    funding,
    price,
  };
}

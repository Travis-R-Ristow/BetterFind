(() => {
  if (window.BetterFindShare) {
    return;
  }

  const MARKER = "~bf=";
  const MARKER_PATTERN = /(?:~|%7E)bf=/gi;
  const MAX_QUERY_LENGTH = 500;
  const OPTION_FLAGS = {
    c: "caseSensitive",
    w: "wholeWord",
    r: "regex",
    a: "diacritics",
    h: "hidden",
  };
  const DEEP_FLAGS = {
    e: "expandCollapsibles",
    s: "sweepScrollers",
    h: "includeHidden",
  };

  const subscribers = [];
  let pending = null;

  function encodeFlags(values, table) {
    return Object.keys(table)
      .filter((flag) => values[table[flag]])
      .join("");
  }

  function decodeFlags(text, table) {
    const values = {};
    Object.keys(table).forEach((flag) => {
      values[table[flag]] = text.includes(flag);
    });
    return values;
  }

  function splitHash(hash) {
    const markers = Array.from(hash.matchAll(MARKER_PATTERN));
    if (!markers.length) {
      return null;
    }
    const last = markers[markers.length - 1];
    return {
      hash: hash.slice(0, last.index),
      payload: hash.slice(last.index + last[0].length),
    };
  }

  function parsePayload(payload) {
    const params = new URLSearchParams(payload);
    const query = params.get("q") || "";
    if (!query || query.length > MAX_QUERY_LENGTH) {
      return null;
    }
    const position = Number.parseInt(params.get("n"), 10);
    return {
      query,
      options: decodeFlags(params.get("o") || "", OPTION_FLAGS),
      deep: params.has("d") ? decodeFlags(params.get("d"), DEEP_FLAGS) : null,
      index: position > 0 ? position - 1 : 0,
    };
  }

  function buildUrl(url, search) {
    const params = new URLSearchParams();
    params.set("q", search.query);
    const options = encodeFlags(search.options, OPTION_FLAGS);
    if (options) {
      params.set("o", options);
    }
    if (search.deep) {
      params.set("d", encodeFlags(search.deep, DEEP_FLAGS));
    }
    params.set("n", String(search.index + 1));

    const target = new URL(url);
    const parts = splitHash(target.hash);
    const hash = parts ? parts.hash : target.hash;
    target.hash = "";
    return `${target.href}${hash || "#"}${MARKER}${params.toString()}`;
  }

  function capture() {
    const parts = splitHash(location.hash);
    if (!parts) {
      return false;
    }
    const hash = parts.hash.length > 1 ? parts.hash : "";
    try {
      history.replaceState(history.state, "", `${location.pathname}${location.search}${hash}`);
    } catch (e) {
      return false;
    }
    pending = parsePayload(parts.payload);
    return Boolean(pending);
  }

  function take() {
    const search = pending;
    pending = null;
    return search;
  }

  function subscribe(listener) {
    subscribers.push(listener);
  }

  window.BetterFindShare = { MAX_QUERY_LENGTH, buildUrl, take, subscribe };

  capture();
  window.addEventListener(
    "hashchange",
    () => {
      if (capture()) {
        subscribers.forEach((listener) => listener());
      }
    },
    true
  );
})();

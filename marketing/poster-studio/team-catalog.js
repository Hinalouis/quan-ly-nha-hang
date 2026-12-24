(function (g) {
  const teams = g.BAY_TEAMS ?? [];
  const normalize = (name) =>
    String(name ?? "")
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLocaleLowerCase("en")
      .replaceAll("&", " and ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/^(fc|afc) | (fc|afc)$/g, "");
  const byName = new Map();
  for (const team of teams) {
    for (const name of new Set(team.aliases.map(normalize))) {
      if (!byName.has(name)) byName.set(name, []);
      byName.get(name).push(team);
    }
  }
  function league(section) {
    const name = normalize(section?.name);
    return /premier league/.test(name)
      ? "pl"
      : /championship|\befl\b/.test(name)
        ? "efl"
        : /big bash|\bbbl\b/.test(name)
          ? "bbl"
          : /test cricket/.test(name)
            ? "test"
            : section?.id;
  }
  function find(name, section) {
    const matches = byName.get(normalize(name)) ?? [];
    const sameLeague = matches.filter(
      (team) => team.league === league(section),
    );
    if (sameLeague.length === 1) return sameLeague[0];
    return matches.length === 1 ? matches[0] : null;
  }
  function options(section) {
    const id = league(section);
    return [...teams].sort(
      (a, b) =>
        Number(b.league === id) - Number(a.league === id) ||
        a.name.localeCompare(b.name),
    );
  }
  g.BAY_TEAM_CATALOG = { teams, find, options, league };
})(globalThis);

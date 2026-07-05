export const ThreatIntel = (() => {

  const MITRE_STIX_URL =
    "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json";

  let mitreIndex = null; // Map<techniqueId, name>

  async function loadMitreData() {
    if (mitreIndex) return mitreIndex;

    try {
      const res = await fetch(MITRE_STIX_URL);
      if (!res.ok) throw new Error(`MITRE fetch failed: ${res.status}`);
      const data = await res.json();

      mitreIndex = new Map();

      data.objects
        .filter(obj => obj.type === "attack-pattern")
        .forEach(obj => {
          const extId = obj.external_references?.find(
            r => r.source_name === "mitre-attack"
          )?.external_id;
          if (extId) mitreIndex.set(extId, obj.name);
        });

      return mitreIndex;
    } catch (err) {
      console.error("MITRE STIX load failed, falling back to static names:", err);
      mitreIndex = new Map(); // empty fallback, static names stay as-is
      return mitreIndex;
    }
  }

  const groups = [
{
  name: "Lazarus Group",

  alias: "Hidden Cobra",

  origin: "North Korea",

  type: "State-Sponsored APT",

  threatLevel: "HIGH",

  score: 92,

  targetSectors: [
    "Financial",
    "Cryptocurrency",
    "Government"
  ],

  campaign: "Operation DreamJob",

  objective:
    "Steal cryptocurrency assets through social engineering and malware deployment.",

  techniques: [

    {
      id: "T1566.001",
      name: "Spearphishing Attachment",
      tactic: "Initial Access"
    },

    {
      id: "T1059",
      name: "Command and Scripting Interpreter",
      tactic: "Execution"
    },

    {
      id: "T1486",
      name: "Data Encrypted for Impact",
      tactic: "Impact"
    }

  ],

  confidence: 92,

  lastActivity:
    "New phishing infrastructure observed",

  malware: [
    "AppleJeus",
    "Volgmer",
    "Manuscrypt"
  ],

  sources: [
    "MITRE ATT&CK",
    "CISA",
    "CrowdStrike"
  ]
},
    {
      name: "APT28",
      alias: "Fancy Bear",
      type: "APT",
      region: "Russia",
      origin: "Russia",
      target: "Government / Defense",
      campaign: "Spearphishing Offensive",
      techniques: [
        { id: "T1566", name: "Phishing" },
        { id: "T1059", name: "Command and Scripting Interpreter" }
      ],
      lastActivity: "Government spearphishing campaign",
      score: 87,
      sources: ["MITRE ATT&CK", "CISA"]
    },
    {
      name: "APT29",
      alias: "Cozy Bear",
      type: "APT",
      region: "Russia",
      origin: "Russia",
      target: "Cloud Infrastructure",
      campaign: "Cloud Intrusion Set",
      techniques: [
        { id: "T1078", name: "Valid Accounts" },
        { id: "T1190", name: "Exploit Public-Facing Application" }
      ],
      lastActivity: "Cloud intrusion attempts detected",
      score: 78,
      sources: ["MITRE ATT&CK", "News"]
    }
  ];

  async function enrichTechniquesWithMitre() {
    const index = await loadMitreData();
    if (index.size === 0) return; // fallback already in place

    groups.forEach(g => {
      g.techniques.forEach(t => {
        if (index.has(t.id)) {
          t.name = index.get(t.id); // overwrite with official MITRE name
        }
      });
    });
  }

  function getLatestAttacks() {
    return groups.map(g => g.lastActivity);
  }

  function getTopGroups(limit = 3) {
    return [...groups]
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
  }

  return {
    loadMitreData,
    enrichTechniquesWithMitre,
    getLatestAttacks,
    getTopGroups
  };

})();

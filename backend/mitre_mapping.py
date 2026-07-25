MITRE_MAPPING = {
    "BRUTE_FORCE": {
        "technique_id": "T1110",
        "technique_name": "Brute Force",
    },
    "CORRELATED_ATTACK": {
        "technique_id": "T1078",
        "technique_name": "Valid Accounts",
    },
    "SUSPICIOUS_ACTIVITY": {
        "technique_id": "T1059",
        "technique_name": "Command and Scripting Interpreter",
    },
    "INTRUSION_ATTEMPT": {
        "technique_id": "T1190",
        "technique_name": "Exploit Public-Facing Application",
    },
    "MULTIPLE_LOGIN": {
        "technique_id": "T1110.001",
        "technique_name": "Password Guessing",
    },
}

def get_mitre(rule_triggered: str):
    return MITRE_MAPPING.get(rule_triggered)

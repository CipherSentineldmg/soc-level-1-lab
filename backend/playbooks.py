PLAYBOOKS = {
    "T1110": [
        "Identify all source IP addresses associated with the brute force activity.",
        "Temporarily block malicious IP addresses on perimeter firewalls and VPN gateways.",
        "Review authentication logs to identify compromised or targeted user accounts.",
        "Force password resets for affected accounts and enable MFA if not already configured.",
        "Document the attack timeline and escalate to Incident Response if successful authentication is detected."
    ],
    "T1110.001": [
        "Review authentication failures to determine the scope of the password guessing campaign.",
        "Apply account lockout policies or adaptive authentication controls.",
        "Block offending IP addresses and monitor for additional attempts from new sources.",
        "Verify whether any successful logins occurred after repeated failures.",
        "Notify affected users and require credential rotation if compromise is suspected."
    ],
    "T1078": [
        "Determine which valid account was used and verify whether the login was authorized.",
        "Review recent authentication history, privilege changes, and lateral movement indicators.",
        "Disable or isolate compromised accounts pending investigation.",
        "Collect endpoint and server artifacts associated with the authenticated session.",
        "Reset credentials and enforce MFA before restoring account access."
    ],
    "T1059": [
        "Capture command-line history and process execution logs from affected systems.",
        "Identify suspicious scripts or interpreters executed during the incident.",
        "Isolate impacted hosts to prevent further command execution.",
        "Acquire forensic evidence before terminating malicious processes when possible.",
        "Review persistence mechanisms and remove any unauthorized scheduled tasks or startup entries."
    ],
    "T1190": [
        "Identify the vulnerable public-facing application and determine the exploited entry point.",
        "Isolate or restrict external access to the affected service.",
        "Collect web server, WAF, and reverse proxy logs for forensic analysis.",
        "Apply the appropriate security patch or mitigation for the exploited vulnerability.",
        "Perform compromise assessment to identify persistence, web shells, or data exfiltration."
    ],
}

def get_playbook(technique_id: str):
    return PLAYBOOKS.get(technique_id)

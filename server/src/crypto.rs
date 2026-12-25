use std::net::Ipv4Addr;

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use hmac::{Hmac, Mac};
use rand::Rng;
use serde::Serialize;
use serde::de::DeserializeOwned;
use sha2::{Digest, Sha256};

type HmacSha256 = Hmac<Sha256>;

const CROCKFORD: &[u8; 32] = b"0123456789abcdefghjkmnpqrstvwxyz";

/// Generate a random Crockford Base32 string of `len` characters.
pub fn random_code(len: usize) -> String {
    let mut rng = rand::rng();
    let mut out = String::with_capacity(len);
    for _ in 0..len {
        let idx = rng.random_range(0..32);
        out.push(CROCKFORD[idx] as char);
    }
    out
}

/// Encode a 4-byte private IPv4 into an 8-character obfuscated Crockford Base32 server tag.
/// Format: 4 bytes (IPv4 XOR mask) + 1 byte (keyed integrity tag) = 40 bits = 8 Base32 chars.
pub fn encode_ip_tag(ip: Ipv4Addr, secret: &[u8; 32]) -> String {
    let octets = ip.octets();
    let mask = ip_mask(secret);
    let check = ip_checksum(octets, secret);

    let bytes = [
        octets[0] ^ mask[0],
        octets[1] ^ mask[1],
        octets[2] ^ mask[2],
        octets[3] ^ mask[3],
        check,
    ];

    let mut bits: u64 = 0;
    for b in bytes {
        bits = (bits << 8) | u64::from(b);
    }

    let mut out = String::with_capacity(8);
    for shift in (0..8).rev() {
        let idx = ((bits >> (shift * 5)) & 0x1f) as usize;
        out.push(CROCKFORD[idx] as char);
    }
    out
}

/// Decode and verify an 8-character obfuscated server tag back to its private IPv4.
pub fn decode_ip_tag(tag: &str, secret: &[u8; 32]) -> Option<Ipv4Addr> {
    if tag.len() != 8 {
        return None;
    }

    let mut bits: u64 = 0;
    for ch in tag.bytes() {
        let val = crockford_val(ch)?;
        bits = (bits << 5) | u64::from(val);
    }

    let bytes = [
        ((bits >> 32) & 0xff) as u8,
        ((bits >> 24) & 0xff) as u8,
        ((bits >> 16) & 0xff) as u8,
        ((bits >> 8) & 0xff) as u8,
        (bits & 0xff) as u8,
    ];

    let mask = ip_mask(secret);
    let octets = [
        bytes[0] ^ mask[0],
        bytes[1] ^ mask[1],
        bytes[2] ^ mask[2],
        bytes[3] ^ mask[3],
    ];

    if ip_checksum(octets, secret) != bytes[4] {
        return None;
    }
    Some(Ipv4Addr::from(octets))
}

fn ip_mask(secret: &[u8; 32]) -> [u8; 4] {
    let mut h = Sha256::new();
    h.update(secret);
    h.update(b"cognotik-mp-ip-mask-v1");
    let digest = h.finalize();
    [digest[0], digest[1], digest[2], digest[3]]
}

fn ip_checksum(octets: [u8; 4], secret: &[u8; 32]) -> u8 {
    let mut h = Sha256::new();
    h.update(secret);
    h.update(b"cognotik-mp-ip-check-v1");
    h.update(octets);
    h.finalize()[0]
}

fn crockford_val(ch: u8) -> Option<u8> {
    let c = ch.to_ascii_lowercase();
    match c {
        b'0' | b'o' => Some(0),
        b'1' | b'i' | b'l' => Some(1),
        b'2'..=b'9' => Some(c - b'0'),
        b'a'..=b'h' => Some(c - b'a' + 10),
        b'j' | b'k' => Some(c - b'j' + 18),
        b'm' | b'n' => Some(c - b'm' + 20),
        b'p'..=b't' => Some(c - b'p' + 22),
        b'v'..=b'z' => Some(c - b'v' + 27),
        _ => None,
    }
}

/// Derive an opaque user ID from `(provider, provider_sub)` without storing PII.
pub fn derive_uid(provider: &str, sub: &str, secret: &[u8; 32]) -> String {
    let mut mac = HmacSha256::new_from_slice(secret).expect("HMAC accepts any key size");
    mac.update(b"cognotik-mp-uid-v1:");
    mac.update(provider.as_bytes());
    mac.update(b":");
    mac.update(sub.as_bytes());
    let tag = mac.finalize().into_bytes();
    let mut hex = String::with_capacity(18);
    hex.push_str("u_");
    for b in &tag[..8] {
        use std::fmt::Write;
        let _ = write!(&mut hex, "{b:02x}");
    }
    hex
}

/// Sign a JSON-serializable payload into `<base64url(json)>.<base64url(hmac)>`.
pub fn sign_token<T: Serialize>(
    payload: &T,
    secret: &[u8; 32],
) -> Result<String, serde_json::Error> {
    let json = serde_json::to_vec(payload)?;
    let b64 = URL_SAFE_NO_PAD.encode(&json);
    let mut mac = HmacSha256::new_from_slice(secret).expect("HMAC accepts any key size");
    mac.update(b64.as_bytes());
    let sig = URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes());
    Ok(format!("{b64}.{sig}"))
}

/// Verify and deserialize a token produced by `sign_token`.
pub fn verify_token<T: DeserializeOwned>(token: &str, secret: &[u8; 32]) -> Option<T> {
    let (b64, sig_b64) = token.split_once('.')?;
    let sig = URL_SAFE_NO_PAD.decode(sig_b64).ok()?;
    let mut mac = HmacSha256::new_from_slice(secret).expect("HMAC accepts any key size");
    mac.update(b64.as_bytes());
    mac.verify_slice(&sig).ok()?;
    let json = URL_SAFE_NO_PAD.decode(b64).ok()?;
    serde_json::from_slice(&json).ok()
}

/// Constant-time string comparison via HMAC equality.
pub fn ct_eq(a: &str, b: &str) -> bool {
    let key = b"cognotik-ct-eq";
    let mut ma = HmacSha256::new_from_slice(key).unwrap();
    ma.update(a.as_bytes());
    let mut mb = HmacSha256::new_from_slice(key).unwrap();
    mb.update(b.as_bytes());
    ma.finalize().into_bytes() == mb.finalize().into_bytes()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ip_tag_roundtrip_and_tamper_detection() {
        let secret = [42u8; 32];
        let ip = Ipv4Addr::new(10, 0, 42, 137);
        let tag = encode_ip_tag(ip, &secret);
        assert_eq!(tag.len(), 8);
        assert_eq!(decode_ip_tag(&tag, &secret), Some(ip));

        // Flip a character -> checksum should fail
        let mut tampered = tag.clone();
        let replacement = if tampered.starts_with('0') { "2" } else { "0" };
        tampered.replace_range(0..1, replacement);
        assert_eq!(decode_ip_tag(&tampered, &secret), None);
    }

    #[test]
    fn token_sign_and_verify() {
        #[derive(Debug, PartialEq, Serialize, serde::Deserialize)]
        struct Claims {
            uid: String,
            exp: u64,
        }
        let secret = [7u8; 32];
        let c = Claims {
            uid: "u_1234".into(),
            exp: 99999,
        };
        let tok = sign_token(&c, &secret).unwrap();
        assert_eq!(verify_token::<Claims>(&tok, &secret), Some(c));
        assert_eq!(verify_token::<Claims>(&format!("{tok}x"), &secret), None);
    }
}

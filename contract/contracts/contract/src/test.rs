#![cfg(test)]
use super::*;
use soroban_sdk::{Env, Address, String};
use soroban_sdk::testutils::{Address as _, Ledger};

#[test]
fn test_register_token() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let token = Address::generate(&env);

    let ok = client.register(
        &token,
        &String::from_str(&env, "StellarToken"),
        &String::from_str(&env, "STL"),
        &18u32,
        &1_000_000_000i128,
    );
    assert!(ok);

    let info = client.info(&token).unwrap();
    assert_eq!(info.name, String::from_str(&env, "StellarToken"));
    assert_eq!(info.symbol, String::from_str(&env, "STL"));
    assert_eq!(info.decimals, 18);
    assert_eq!(info.total_supply, 1_000_000_000);
}

#[test]
fn test_prevent_duplicate_registration() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let token = Address::generate(&env);

    assert!(client.register(
        &token,
        &String::from_str(&env, "T"),
        &String::from_str(&env, "T"),
        &18u32,
        &100i128,
    ));
    assert!(!client.register(
        &token,
        &String::from_str(&env, "T2"),
        &String::from_str(&env, "T2"),
        &18u32,
        &200i128,
    ));
}

#[test]
fn test_submit_snapshot() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let token = Address::generate(&env);
    client.register(
        &token,
        &String::from_str(&env, "Test"),
        &String::from_str(&env, "TST"),
        &18u32,
        &1_000_000i128,
    );

    env.ledger().with_mut(|l| l.timestamp = 1000);
    client.snapshot(&token, &150i128, &50000i128, &250u32, &150000i128);

    let snaps = client.history(&token);
    assert_eq!(snaps.len(), 1);
    let s = snaps.get(0).unwrap();
    assert_eq!(s.timestamp, 1000);
    assert_eq!(s.price, 150);
    assert_eq!(s.volume_24h, 50000);
    assert_eq!(s.holders, 250);
    assert_eq!(s.market_cap, 150000);
}

#[test]
fn test_multiple_snapshots() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let token = Address::generate(&env);
    client.register(
        &token,
        &String::from_str(&env, "T"),
        &String::from_str(&env, "T"),
        &18u32,
        &100i128,
    );

    for i in 0..5 {
        env.ledger().with_mut(|l| l.timestamp = 1000 + i * 100);
        client.snapshot(&token, &(((i + 1) * 100) as i128), &1000i128, &100u32, &10000i128);
    }

    let snaps = client.history(&token);
    assert_eq!(snaps.len(), 5);
    assert_eq!(snaps.get(0).unwrap().price, 100);
    assert_eq!(snaps.get(4).unwrap().price, 500);
}

#[test]
fn test_list_tokens() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let t1 = Address::generate(&env);
    let t2 = Address::generate(&env);

    client.register(
        &t1,
        &String::from_str(&env, "A"),
        &String::from_str(&env, "A"),
        &18u32,
        &100i128,
    );
    client.register(
        &t2,
        &String::from_str(&env, "B"),
        &String::from_str(&env, "B"),
        &18u32,
        &200i128,
    );

    let tokens = client.tokens();
    assert_eq!(tokens.len(), 2);
    assert_eq!(tokens.get(0).unwrap(), t1);
    assert_eq!(tokens.get(1).unwrap(), t2);
}

#[test]
fn test_unregistered_token_queries() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let token = Address::generate(&env);
    assert!(client.info(&token).is_none());
    assert_eq!(client.history(&token).len(), 0);
    assert_eq!(client.tokens().len(), 0);
}

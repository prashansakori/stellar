#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String, Vec};

#[contracttype]
pub enum DataKey {
    Tokens,
    TokenInfo(Address),
    History(Address),
}

#[contracttype]
#[derive(Clone)]
pub struct TokenInfo {
    pub name: String,
    pub symbol: String,
    pub decimals: u32,
    pub total_supply: i128,
}

#[contracttype]
#[derive(Clone)]
pub struct Snapshot {
    pub timestamp: u64,
    pub price: i128,
    pub volume_24h: i128,
    pub holders: u32,
    pub market_cap: i128,
}

#[contract]
pub struct Contract;

#[contractimpl]
impl Contract {
    pub fn register(
        env: Env,
        token: Address,
        name: String,
        symbol: String,
        decimals: u32,
        total_supply: i128,
    ) -> bool {
        if env.storage().persistent().has(&DataKey::TokenInfo(token.clone())) {
            return false;
        }
        let mut tokens: Vec<Address> = env
            .storage()
            .instance()
            .get(&DataKey::Tokens)
            .unwrap_or(Vec::new(&env));
        let info = TokenInfo { name, symbol, decimals, total_supply };
        env.storage()
            .persistent()
            .set(&DataKey::TokenInfo(token.clone()), &info);
        tokens.push_back(token);
        env.storage().instance().set(&DataKey::Tokens, &tokens);
        true
    }

    pub fn snapshot(
        env: Env,
        token: Address,
        price: i128,
        volume_24h: i128,
        holders: u32,
        market_cap: i128,
    ) {
        let mut history: Vec<Snapshot> = env
            .storage()
            .persistent()
            .get(&DataKey::History(token.clone()))
            .unwrap_or(Vec::new(&env));
        let ts = env.ledger().timestamp();
        history.push_back(Snapshot {
            timestamp: ts,
            price,
            volume_24h,
            holders,
            market_cap,
        });
        if history.len() > 100 {
            history.remove(0);
        }
        env.storage()
            .persistent()
            .set(&DataKey::History(token), &history);
    }

    pub fn info(env: Env, token: Address) -> Option<TokenInfo> {
        env.storage().persistent().get(&DataKey::TokenInfo(token))
    }

    pub fn history(env: Env, token: Address) -> Vec<Snapshot> {
        env.storage()
            .persistent()
            .get(&DataKey::History(token))
            .unwrap_or(Vec::new(&env))
    }

    pub fn tokens(env: Env) -> Vec<Address> {
        env.storage()
            .instance()
            .get(&DataKey::Tokens)
            .unwrap_or(Vec::new(&env))
    }
}

mod test;

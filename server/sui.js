import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import util from 'util';
import crypto from 'crypto';

const execPromise = util.promisify(exec);

export const compileSuiContract = async ({
    name,
    symbol,
    decimals = 9,
    totalSupply,
    burnEnabled,
    mintEnabled,
    ownershipTransferEnabled,
    pausableEnabled,
    logoUrl = '',
    description = ''
}) => {
    const buildId = crypto.randomBytes(8).toString('hex');
    const buildDir = path.join(process.cwd(), 'server', 'builds', buildId);

    // Create directories
    fs.mkdirSync(path.join(buildDir, 'sources'), { recursive: true });
    // Ensure the module name isn't exactly 'sui' which conflicts with framework
    let moveModuleName = symbol.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (moveModuleName === 'sui') moveModuleName = 'sui_coin';

    const structName = symbol.toUpperCase().replace(/[^A-Z0-9_]/g, '');

    // Generate Move.toml
    const moveToml = `[package]
name = "${name.replace(/[^a-zA-Z0-9_]/g, '') === 'sui' ? 'sui_coin' : name.replace(/[^a-zA-Z0-9_]/g, '')}"
version = "0.0.1"
edition = "2024"

[dependencies]
`;
    fs.writeFileSync(path.join(buildDir, 'Move.toml'), moveToml);

    // Generate sources/token.move
    let fieldsStr = pausableEnabled ? `\n    paused: bool,` : '';
    let treasuryCapType = `coin::TreasuryCap<${structName}>`;

    let moveSource = `module ${moveModuleName}::${moveModuleName} {
    use sui::coin::{Self, TreasuryCap};
    use sui::url;
    
    public struct ${structName} has drop {}
a
    ${ownershipTransferEnabled || mintEnabled || burnEnabled || pausableEnabled ? `
    public struct AdminCap has key, store {
        id: UID,
    }` : ''}

    ${pausableEnabled ? `
    public struct PauseState has key {
        id: UID,
        is_paused: bool,
    }
    ` : ''}

    fun init(witness: ${structName}, ctx: &mut TxContext) {
        let (mut treasury_cap, metadata) = coin::create_currency(
            witness,
            ${decimals},
            b"${symbol}",
            b"${name}",
            b"${description}",
            ${logoUrl ? `option::some(url::new_unsafe_from_bytes(b"${logoUrl}"))` : 'option::none()'},
            ctx
        );

        ${pausableEnabled ? `
        transfer::share_object(PauseState {
            id: object::new(ctx),
            is_paused: false,
        });
        ` : ''}

        coin::mint_and_transfer(
            &mut treasury_cap,
            ${totalSupply} * 1_000_000_000, 
            ctx.sender(),
            ctx
        );

        ${ownershipTransferEnabled || mintEnabled || burnEnabled || pausableEnabled ? `
        let admin_cap = AdminCap { id: object::new(ctx) };
        transfer::public_transfer(admin_cap, ctx.sender());
        ` : ''}

        ${!mintEnabled && !burnEnabled ? `
        // TreasuryCap not needed if we can't mint/burn
        transfer::public_freeze_object(treasury_cap);
        ` : `
        // Store TreasuryCap wrapped in an object or share it (in real impl, we keep it with admin or freeze depending on logic).
        // Since TreasuryCap has store, owner can just keep it.
        transfer::public_transfer(treasury_cap, ctx.sender());
        `}

        transfer::public_freeze_object(metadata);
    }

    ${mintEnabled ? `
    public entry fun mint(
        _: &AdminCap, 
        treasury_cap: &mut TreasuryCap<${structName}>, 
        amount: u64, 
        recipient: address, 
        ctx: &mut TxContext
    ) {
        coin::mint_and_transfer(treasury_cap, amount, recipient, ctx);
    }
    ` : ''}

    ${burnEnabled ? `
    public entry fun burn(
        treasury_cap: &mut TreasuryCap<${structName}>, 
        coin: coin::Coin<${structName}>
    ) {
        coin::burn(treasury_cap, coin);
    }
    ` : ''}

    ${pausableEnabled ? `
    public entry fun pause(_: &AdminCap, state: &mut PauseState) {
        state.is_paused = true;
    }

    public entry fun unpause(_: &AdminCap, state: &mut PauseState) {
        state.is_paused = false;
    }
    
    // Custom transfer that checks pause state
    public entry fun transfer(
        coin: coin::Coin<${structName}>,
        recipient: address,
        state: &PauseState
    ) {
        assert!(!state.is_paused, 1);
        transfer::public_transfer(coin, recipient);
    }
    ` : ''}
    
    // Transfer logic for generic coins defaults to public_transfer inherently in sui, 
    // pausable is tricky without a custom token standard wrapper on Sui, but the logic above gives a basic pause capability on custom \`transfer\` entry.
}
`;

    fs.writeFileSync(path.join(buildDir, 'sources', 'token.move'), moveSource);

    try {
        // Compile using sui CLI
        const { stdout, stderr } = await execPromise(`sui move build --dump-bytecode-as-base64`, { cwd: buildDir });

        // Parse the JSON output from stdout
        // sui move build --dump-bytecode-as-base64 outputs a JSON array: {"modules": ["base64..."], "dependencies": ["base64..."]}
        let compiledData;
        try {
            const jsonMatch = stdout.match(/\{"modules":.*"dependencies":.*\}/s);
            if (jsonMatch) {
                compiledData = JSON.parse(jsonMatch[0]);
            } else {
                compiledData = JSON.parse(stdout);
            }
        } catch (e) {
            console.error("Failed to parse SUI build output:", stdout);
            throw new Error("Compilation failed: Invalid SUI CLI output");
        }

        // Cleanup build dir
        fs.rmSync(buildDir, { recursive: true, force: true });

        return compiledData;
    } catch (error) {
        fs.rmSync(buildDir, { recursive: true, force: true });
        console.error("Sui Build Error:", error);
        throw new Error(`Compilation failed: ${error.message}`);
    }
};

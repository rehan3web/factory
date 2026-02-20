#[allow(deprecated_usage)]
module seafi::seafi {

    use sui::coin;


    /// One-Time Witness
    public struct SEAFI has drop {}

    const TOTAL_SUPPLY: u64 = 10000000_000000; // 10M with 6 decimals

    #[allow(lint(share_owned))]
    fun init(witness: SEAFI, ctx: &mut TxContext) {

        let (mut treasury_cap, metadata) = coin::create_currency(
            witness,
            6,                  // decimals
            b"SFI",             // symbol
            b"SeaFI",           // name
            b"SeaFI Token - Fixed Supply 10M",
            option::none(),     // no icon
            ctx
        );

        // Mint fixed 10M supply
        let coin = coin::mint(
            &mut treasury_cap,
            TOTAL_SUPPLY,
            ctx
        );

        // Transfer full supply to owner (deployer)
        transfer::public_transfer(coin, ctx.sender());

        // Destroy treasury cap to prevent further minting
        transfer::public_freeze_object(treasury_cap);

        transfer::public_share_object(metadata);
    }

    #[test_only]
    public(package) fun init_for_testing(ctx: &mut TxContext) {
        init(SEAFI {}, ctx)
    }
}

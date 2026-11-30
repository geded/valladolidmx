# Payment configuration

- Payment options reuse `platform_settings` and both existing checkout handlers; browser availability and server enforcement share `method-rules.ts`. Why: no alternate payment engine or activation by credentials alone.
- Bank details use a private settings row; transfer proofs use the private documents bucket and immutable `concierge_order_events`. Only the verified order owner uploads and authorized operations staff review under the order lock. Why: no public financial files, self-confirmation, duplicate receipt table or second reservation authority.
module proof_anchor::proof_anchor;

use std::string::String;
use sui::event;

public struct ProofAnchored has copy, drop {
    scenario_id: String,
    content_hash: String,
    blob_id: String,
    blob_object_id: String,
    verifier_sig: String,
}

public entry fun anchor(
    scenario_id: String,
    content_hash: String,
    blob_id: String,
    blob_object_id: String,
    verifier_sig: String,
) {
    event::emit(ProofAnchored {
        scenario_id,
        content_hash,
        blob_id,
        blob_object_id,
        verifier_sig,
    });
}

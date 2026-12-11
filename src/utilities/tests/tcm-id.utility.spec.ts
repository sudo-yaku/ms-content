import { expect } from "chai";
import { TcmIdUtility } from "../tcm-id.utility";

describe("[Utility] TcmIdUtility", function() {
    describe("[Method] parseItemId", function() {
        context("[Success] Sanity Test", function() {
            let tcmId: string;

            let response: number | undefined;
            before(function() {
                tcmId = "tcm:58-23965-32";

                response = TcmIdUtility.parseItemId(tcmId);
            });

            it("should have returned the numeric item id", function() {
                expect(response).to.equal(23965);
            });
        });

        context("[Success] Tcm Id Without Item Type", function() {
            let tcmId: string;

            let response: number | undefined;
            before(function() {
                tcmId = "tcm:58-23965";

                response = TcmIdUtility.parseItemId(tcmId);
            });

            it("should have returned the numeric item id", function() {
                expect(response).to.equal(23965);
            });
        });

        context("[Success] Missing Tcm Id", function() {
            let response: number | undefined;
            before(function() {
                response = TcmIdUtility.parseItemId();
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });

        context("[Success] Unrecognized Tcm Id Format", function() {
            let tcmId: string;

            let response: number | undefined;
            before(function() {
                tcmId = "not-a-tcm-id";

                response = TcmIdUtility.parseItemId(tcmId);
            });

            it("should have returned undefined", function() {
                expect(response).to.not.exist;
            });
        });
    });
});

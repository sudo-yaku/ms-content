import { FieldsMockUtility, MockModelParams, MockUtility } from "@udx-node/testing";
import { TridionFieldsMockUtility } from "@udx-node/tridion-connector";
import { ContentGraphQlLogicModel, TridionPageResponseLogicModel } from "../../models/logic";

export interface MockTridionPageResponseLogicModelParams extends MockModelParams<TridionPageResponseLogicModel> {
    data?: any;
}

export interface MockTridionContentGraphQlLogicModelParams extends MockModelParams<ContentGraphQlLogicModel> {
    data?: any;
}
export class TridionLogicModelsMockUtility {
    /**
     * Provides a mock of the TridionPageResponseLogicModel.
     */
    public static tridionPageResponseLogicModel(params?: MockTridionPageResponseLogicModelParams): TridionPageResponseLogicModel {
        const ret = MockUtility.mockModel(TridionPageResponseLogicModel, params, {
            id: TridionFieldsMockUtility.id(),
            RevisionDate: FieldsMockUtility.isoDateTimeString(),
            data: {}
        });
        ret.data = params?.data ?? {};
        return ret;
    }

    /**
     * Provides a mock of the ContentGraphQlLogicModel used by the GraphQL flow
     * (matches the `{ id, schema, data }` shape produced by
     * `TridionRawContentUtility.flatten`).
     */
    public static tridionContentGraphQlLogicModel(params?: MockTridionContentGraphQlLogicModelParams): ContentGraphQlLogicModel {
        const ret = MockUtility.mockModel(ContentGraphQlLogicModel, params, {
            id: TridionFieldsMockUtility.contentId(),
            schema: TridionFieldsMockUtility.schemaRootName(),
            data: {}
        });
        ret.data = params?.data ?? {};
        return ret;
    }
}

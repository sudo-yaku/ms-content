import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { FieldsMockUtility, MockModelParams, MockUtility } from "@udx-node/testing";
import { TridionFieldsMockUtility } from "@udx-node/tridion-connector";
import { ContentGraphQlLogicModel, ContentLabelLogicModel, ContentLogicModel, PageLogicModel, ResortAreaCodeConfigLogicModel } from "../../models/logic";

export interface MockResortAreaCodeConfigLogicModelParams extends MockModelParams<ResortAreaCodeConfigLogicModel> {}

export interface MockContentLogicModelParams extends MockModelParams<ContentLogicModel> {
    data?: any;
}

export interface MockContentGraphQlLogicModelParams extends MockModelParams<ContentGraphQlLogicModel> {
    data?: any;
}

export interface MockContentLabelLogicModelParams extends MockModelParams<ContentLabelLogicModel> {
    elements?: any;
}

export interface MockPageLogicModelParams extends MockModelParams<PageLogicModel> {
    data?: any;
}

export class LogicMockUtility {
    /**
     * Provides a mock of the ResortAreaCodeConfigLogicModel.
     */
    public static resortAreaCodeConfigLogicModel(params?: MockResortAreaCodeConfigLogicModelParams): ResortAreaCodeConfigLogicModel {
        return MockUtility.mockModel(ResortAreaCodeConfigLogicModel, params, {
            resortAreaCode: ContentResortAreaCodeEnum.UOR,
            defaultLanguage: "en-US",
            tridionServer: "test-url",
            mobileTridionServer: "test-url",
            webDomain: "test-url",
            mobileMultimediaUrl: "test-url",
            graphQlEndpoint: "cd/api",
            graphQlMediaUrl: "graphQl.mediaUrl",
            graphQlMobilePath: "mobile"
        });
    }

    /**
     * Provides a mock of the ContentLogicModel.
     */
    public static contentLogicModel(params?: MockContentLogicModelParams): ContentLogicModel {
        const ret = MockUtility.mockModel(ContentLogicModel, params, {
            id: TridionFieldsMockUtility.id(),
            schema: TridionFieldsMockUtility.schemaRootName(),
            data: {}
        });
        ret.data = params?.data ?? {};
        return ret;
    }

    /**
     * Provides a mock of the ContentGraphQlLogicModel used by the GraphQL flow.
     */
    public static contentGraphQlLogicModel(params?: MockContentGraphQlLogicModelParams): ContentGraphQlLogicModel {
        const ret = MockUtility.mockModel(ContentGraphQlLogicModel, params, {
            id: TridionFieldsMockUtility.id(),
            schema: TridionFieldsMockUtility.schemaRootName(),
            data: {}
        });
        ret.data = params?.data ?? {};
        return ret;
    }

    /**
     * Provides a mock of the ContentLabelLogicModel.
     */
    public static contentLabelLogicModel(params?: MockContentLabelLogicModelParams): ContentLabelLogicModel {
        const ret = MockUtility.mockModel(ContentLabelLogicModel, params, {
            id: TridionFieldsMockUtility.id(),
            lastModifiedAt: FieldsMockUtility.isoDateTimeString(),
            elements: {}
        });
        ret.elements = params?.elements ?? {};
        return ret;
    }

    /**
     * Provides a mock of the PageLogicModel.
     */
    public static pageLogicModel(params?: MockPageLogicModelParams): PageLogicModel {
        const ret = MockUtility.mockModel(PageLogicModel, params, {
            id: TridionFieldsMockUtility.id(),
            schema: TridionFieldsMockUtility.schemaRootName(),
            data: {}
        });
        ret.data = params?.data ?? {};
        return ret;
    }
}

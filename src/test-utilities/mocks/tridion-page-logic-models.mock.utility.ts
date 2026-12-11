import { MockListParamsType, MockModelParams, MockUtility } from "@udx-node/testing";
import { TridionFieldsMockUtility } from "@udx-node/tridion-connector";
import { TridionComponentPresentationLogicModel } from "../../models/logic/tridion-component-presentation.logic.model";
import { TridionComponentTemplateLogicModel } from "../../models/logic/tridion-component-template.logic.model";
import { TridionComponentLogicModel } from "../../models/logic/tridion-component.logic.model";
import { TridionEmbeddedResourceLogicModel } from "../../models/logic/tridion-embedded-resource.logic.model";
import { TridionFieldLogicModel } from "../../models/logic/tridion-field.logic.model";
import { TridionFieldsLogicModel } from "../../models/logic/tridion-fields.logic.model";
import { TridionLinkedComponentValueLogicModel } from "../../models/logic/tridion-linked-component-value.logic.model";
import { TridionPageLogicModel } from "../../models/logic/tridion-page.logic.model";

export interface MockTridionLinkedComponentValueLogicModelParams extends MockModelParams<TridionLinkedComponentValueLogicModel> {}

export interface MockTridionComponentTemplateLogicModelParams extends MockModelParams<TridionComponentTemplateLogicModel> {}

export interface MockTridionFieldLogicModelParams extends MockModelParams<TridionFieldLogicModel> {
    embeddedValues?: MockListParamsType<MockTridionEmbeddedResourceLogicModelParams>;
    linkedComponentValues?: MockListParamsType<MockTridionLinkedComponentValueLogicModelParams>;
}

export interface MockTridionEmbeddedResourceLogicModelParams extends MockModelParams<TridionEmbeddedResourceLogicModel> {
    keyParams?: MockTridionFieldLogicModelParams;
    valueParams?: MockTridionFieldLogicModelParams;
}

export interface MockTridionFieldsLogicModelParams extends MockModelParams<TridionFieldsLogicModel> {
    resourceParams?: MockTridionFieldLogicModelParams;
}

export interface MockTridionComponentLogicModelParams extends MockModelParams<TridionComponentLogicModel> {
    fieldsParams?: MockTridionFieldsLogicModelParams;
}

export interface MockTridionComponentPresentationLogicModelParams extends MockModelParams<TridionComponentPresentationLogicModel> {
    componentParams?: MockTridionComponentLogicModelParams;
    componentTemplateParams?: MockTridionComponentTemplateLogicModelParams;
}

export interface MockTridionPageLogicModelParams extends MockModelParams<TridionPageLogicModel> {
    componentPresentationsParams?: MockListParamsType<MockTridionComponentPresentationLogicModelParams>;
}

/**
 * Mocks for the Tridion logic models the page transforms depend on (see `src/models/logic/tridion-*.logic.model.ts`).
 */
export class TridionPageLogicModelsMockUtility {
    /**
     * Provides a mock of the TridionLinkedComponentValueLogicModel.
     */
    public static tridionLinkedComponentValueLogicModel(
        params?: MockTridionLinkedComponentValueLogicModelParams
    ): TridionLinkedComponentValueLogicModel {
        return MockUtility.mockModel(TridionLinkedComponentValueLogicModel, params, { id: TridionFieldsMockUtility.tcmId() });
    }

    /**
     * Provides a mock of the TridionComponentTemplateLogicModel.
     */
    public static tridionComponentTemplateLogicModel(
        params?: MockTridionComponentTemplateLogicModelParams
    ): TridionComponentTemplateLogicModel {
        return MockUtility.mockModel(TridionComponentTemplateLogicModel, params, { id: TridionFieldsMockUtility.tcmId() });
    }

    /**
     * Provides a mock of the TridionFieldLogicModel.
     */
    public static tridionFieldLogicModel(params?: MockTridionFieldLogicModelParams): TridionFieldLogicModel {
        const ret = MockUtility.mockModel(TridionFieldLogicModel, params, { values: [] });
        ret.embeddedValues = MockUtility.mockArray({
            mockFunction: TridionPageLogicModelsMockUtility.tridionEmbeddedResourceLogicModel.bind(TridionPageLogicModelsMockUtility),
            params: params?.embeddedValues,
            defaultCount: 0
        }, false);
        ret.linkedComponentValues = MockUtility.mockArray({
            mockFunction: TridionPageLogicModelsMockUtility.tridionLinkedComponentValueLogicModel.bind(TridionPageLogicModelsMockUtility),
            params: params?.linkedComponentValues,
            defaultCount: 0
        }, false);
        return ret;
    }

    /**
     * Provides a mock of the TridionEmbeddedResourceLogicModel.
     */
    public static tridionEmbeddedResourceLogicModel(params?: MockTridionEmbeddedResourceLogicModelParams): TridionEmbeddedResourceLogicModel {
        const ret = MockUtility.mockModel(TridionEmbeddedResourceLogicModel, params, {});
        ret.key = TridionPageLogicModelsMockUtility.tridionFieldLogicModel(params?.keyParams);
        ret.value = TridionPageLogicModelsMockUtility.tridionFieldLogicModel(params?.valueParams);
        return ret;
    }

    /**
     * Provides a mock of the TridionFieldsLogicModel.
     */
    public static tridionFieldsLogicModel(params?: MockTridionFieldsLogicModelParams): TridionFieldsLogicModel {
        const ret = MockUtility.mockModel(TridionFieldsLogicModel, params, {});
        if (params?.resourceParams) {
            ret.resource = TridionPageLogicModelsMockUtility.tridionFieldLogicModel(params.resourceParams);
        }
        return ret;
    }

    /**
     * Provides a mock of the TridionComponentLogicModel.
     */
    public static tridionComponentLogicModel(params?: MockTridionComponentLogicModelParams): TridionComponentLogicModel {
        const ret = MockUtility.mockModel(TridionComponentLogicModel, params, {
            id: TridionFieldsMockUtility.tcmId(),
            fields: TridionPageLogicModelsMockUtility.tridionFieldsLogicModel()
        });
        ret.fields = TridionPageLogicModelsMockUtility.tridionFieldsLogicModel(params?.fieldsParams);
        return ret;
    }

    /**
     * Provides a mock of the TridionComponentPresentationLogicModel.
     */
    public static tridionComponentPresentationLogicModel(
        params?: MockTridionComponentPresentationLogicModelParams
    ): TridionComponentPresentationLogicModel {
        const ret = MockUtility.mockModel(TridionComponentPresentationLogicModel, params, {
            component: TridionPageLogicModelsMockUtility.tridionComponentLogicModel(),
            isDynamic: false
        });
        ret.component = TridionPageLogicModelsMockUtility.tridionComponentLogicModel(params?.componentParams);
        if (params?.componentTemplateParams) {
            ret.componentTemplate = TridionPageLogicModelsMockUtility.tridionComponentTemplateLogicModel(params.componentTemplateParams);
        }
        return ret;
    }

    /**
     * Provides a mock of the TridionPageLogicModel.
     */
    public static tridionPageLogicModel(params?: MockTridionPageLogicModelParams): TridionPageLogicModel {
        const ret = MockUtility.mockModel(TridionPageLogicModel, params, {});
        ret.componentPresentations = MockUtility.mockArray({
            mockFunction: TridionPageLogicModelsMockUtility.tridionComponentPresentationLogicModel.bind(TridionPageLogicModelsMockUtility),
            params: params?.componentPresentationsParams,
            defaultCount: 0
        }, false);
        return ret;
    }
}

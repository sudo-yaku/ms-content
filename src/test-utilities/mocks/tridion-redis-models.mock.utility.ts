import { MockListParamsType, MockModelParams, MockUtility } from "@udx-node/testing";
import { TridionMobileCollectionConfigRedisModel, TridionPublicationRedisModel } from "../../models/adapters/redis";
import { TridionMicrositeConfigurationWrapperRedisModel } from "../../models/adapters/redis/tridion-microsite-configuration-wrapper.redis.model";
import { TridionMicrositeConfigurationRedisModel } from "../../models/adapters/redis/tridion-microsite-configuration.redis.model";
import { TridionFieldsMockUtility } from "./tridion-fields.mock.utility";

export interface MockTridionPublicationRedisModelParams extends MockModelParams<TridionPublicationRedisModel> { };

export interface MockTridionMicrositeConfigurationRedisModelParams extends MockModelParams<TridionMicrositeConfigurationRedisModel> { }

export interface MockTridionMicrositeConfiguraionWrapperRedisModelParams extends MockModelParams<TridionMicrositeConfigurationWrapperRedisModel> {
    data?: MockListParamsType<MockTridionMicrositeConfigurationRedisModelParams>;
}

export interface MockTridionPublicationRedisModelParams extends MockModelParams<TridionPublicationRedisModel> { };

export interface MockTridionMobileCollectionConfigRedisModelParams extends MockModelParams<TridionMobileCollectionConfigRedisModel> { };

export class TridionRedisModelsMockUtility {

    /**
     * A helper method to create a TridionPublicationRedisModel instance
     *
     * @param params the mock parameters to use in place of the defaults
     **/
    public static tridionPublicationRedisModel(params?: MockTridionPublicationRedisModelParams): TridionPublicationRedisModel {
        return MockUtility.mockModel(
            TridionPublicationRedisModel,
            params,
            {
                publicationId: TridionFieldsMockUtility.publicationId()
            }
        );
    }

    /**
     * A helper method to create a TridionMicrositeConfigurationRedisModel instance
     *
     * @param params the mock parameters to use in place of the defaults
     **/
    public static tridionMicrositeConfigurationRedisModel(params?: MockTridionMicrositeConfigurationRedisModelParams): TridionMicrositeConfigurationRedisModel {
        return MockUtility.mockModel(
            TridionMicrositeConfigurationRedisModel,
            params,
            {
                site: TridionFieldsMockUtility.micrositeName(),
                domain: TridionFieldsMockUtility.micrositeDomain()
            }
        );
    }

    /**
     * A helper method to create a TridionMicrositeConfigurationWrapperRedisModel instance
     *
     * @param params the mock parameters to use in place of the defaults
     **/
    public static tridionMicrositeConfigurationWrapperRedisModel(
        params?: MockTridionMicrositeConfiguraionWrapperRedisModelParams
    ): TridionMicrositeConfigurationWrapperRedisModel {
        const ret = MockUtility.mockModel(
            TridionMicrositeConfigurationWrapperRedisModel,
            params,
            {}
        );
        ret.data = MockUtility.mockArray(
            {
                mockFunction: this.tridionMicrositeConfigurationRedisModel.bind(this),
                params: params?.data
            },
            false
        );
        return ret;
    }

    /**
     * A helper method to create a TridionContentConfigRedisModel instance
     *
     * @param params the mock parameters to use in place of the defaults
     */
    public static tridionMobileCollectionConfigRedisModel(params?: MockTridionMobileCollectionConfigRedisModelParams): TridionMobileCollectionConfigRedisModel {
        return MockUtility.mockModel(
            TridionMobileCollectionConfigRedisModel,
            params,
            {
                mobileChildComponentTemplateId: TridionFieldsMockUtility.templateId(),
                mobileCollectionTemplateId: TridionFieldsMockUtility.templateId(),
                mobileAllSetAndLayoutCollectionsTemplateId: TridionFieldsMockUtility.templateId()
            }
        );
    }
}


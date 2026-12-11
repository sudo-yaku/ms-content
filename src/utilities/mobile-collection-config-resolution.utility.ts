import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { MobileCollectionConfigRedisAdapter } from "../adapters/redis/mobile-collection-config.redis.adapter";
import { ContentTridionAdapter } from "../adapters/tridion/content.tridion.adapter";
import { TransformGroupEnum } from "../enums/transform-group.enum";
import { ContentNotFoundError } from "../errors";
import { logger } from "../logger";
import { TridionMobileCollectionConfigRedisModel } from "../models/adapters/redis";
import { ContentGraphQlLogicModel } from "../models/logic";
import { SiteUrlUtility } from "./site-url.utility";
import { TridionRawContentUtility } from "./tridion-raw-content.utility";

export class MobileCollectionConfigResolutionUtility {

    private static MS_CONTENT_CONFIGS_CONTENT_ID = "ms-content-configs";

    /**
     * Retrieve the content config for the specified resort
     *
     * @param resortAreaCode the full resort area config
     * @param siteUrl the Tridion site URL associated with the request
     * @param publicationId the language specific resort publicationId
     * @param sourcePath the source path for error reporting
     * @param publicationType the type of publication for the request
     * @returns the content config that are valid for the requested resort
     */
    public static async getMobileCollectionConfigs(
        resortAreaCode: ContentResortAreaCodeEnum,
        siteUrl: string,
        publicationId: number,
        sourcePath: string,
        publicationType: string
    ): Promise<TridionMobileCollectionConfigRedisModel> {
        const operationId = "MobileCollectionConfigResolutionUtility.getMobileCollectionConfigs";
        const commonLogFields = { resortAreaCode, publicationId, sourcePath };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);

        const contentConfigFromRedis = await MobileCollectionConfigRedisAdapter.getMobileCollectionConfigs(publicationId);

        if (contentConfigFromRedis) {
            return contentConfigFromRedis;
        }
        logger.debug("No config found in redis. Querying Tridion", commonLogFields, operationId);

        const contentConfigRawResponse = await ContentTridionAdapter.getContentByIdsGraphQl(
            resortAreaCode,
            [this.MS_CONTENT_CONFIGS_CONTENT_ID],
            siteUrl,
            SiteUrlUtility.NAMESPACE_ID,
            publicationId,
            publicationType
        );

        if (!contentConfigRawResponse.edges.length) {
            throw new ContentNotFoundError(sourcePath, "publication_type");
        }
        const contentConfigFlattened: ContentGraphQlLogicModel[] = [];
        for (const edge of contentConfigRawResponse.edges) {
            const flatContentConfig = TridionRawContentUtility.flatten(edge.node?.rawContent?.data);
            if (flatContentConfig) {
                contentConfigFlattened.push(flatContentConfig);
            }
        }

        const configEntries = contentConfigFlattened[0].data.configs as Array<{ Key: string; Value: string }>;
        const result = Object.fromEntries(configEntries.map(
            ({ Key, Value }) => [Key, Value]
        ));

        const contentConfigs = TransformUtility.createModel(
            TridionMobileCollectionConfigRedisModel,
            result,
            {
                groups: [TransformGroupEnum.FROM_TRIDION]
            }
        );

        await MobileCollectionConfigRedisAdapter.setMobileCollectionConfigs(publicationId, contentConfigs);

        return contentConfigs;
    }

}

import { ContentResortAreaCodeEnum } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { TransformGroupEnum } from "../enums/transform-group.enum";
import { env } from "../env";
import { logger } from "../logger";
import { ContentLogicModel } from "../models/logic/content.logic.model";
import { ResortAreaCodeConfigLogicModel } from "../models/logic/resort-area-code-config.logic.model";

export class ContentResortAreaCodeUtility {
    /**
     * The configs for the resort area codes.
     */
    private static RESORT_AREAS_CONFIGS: ResortAreaCodeConfigLogicModel[] = TransformUtility.createModel(ResortAreaCodeConfigLogicModel, [
        { resortAreaCode: ContentResortAreaCodeEnum.UOR, ...env.serviceConnectors.tridion.UOR },
        { resortAreaCode: ContentResortAreaCodeEnum.USH, ...env.serviceConnectors.tridion.USH },
        { resortAreaCode: ContentResortAreaCodeEnum.USJ, ...env.serviceConnectors.tridion.USJ },
        { resortAreaCode: ContentResortAreaCodeEnum.UHULV, ...env.serviceConnectors.tridion.UHULV },
        { resortAreaCode: ContentResortAreaCodeEnum.UKRFR, ...env.serviceConnectors.tridion.UKRFR }
    ], { groups: [TransformGroupEnum.FROM_ENV] });

    /**
     * The default schema replacement options.
     */
    private static DEFAULT_SCHEMA_REPLACEMENTS = [
        "Places",
        "MobileLayoutCollection"
    ];

    /**
     * The resort specific schema replacement options.
     */
    private static SCHEMA_REPLACEMENTS: { [key in ContentResortAreaCodeEnum]: string[] } = {
        [ContentResortAreaCodeEnum.UOR]: [
            "MobileCollection"
        ],
        [ContentResortAreaCodeEnum.USH]: [
            "MobileCollection"
        ],
        [ContentResortAreaCodeEnum.USJ]: [],
        [ContentResortAreaCodeEnum.UKRFR]: [],
        [ContentResortAreaCodeEnum.UHULV]: []
    };

    /**
     * The resort area codes whose legacy Tridion page responses contain the full Tridion metadata
     * (folders, publications, empty value arrays, XPaths, etc.) instead of the compact format.
     */
    private static FULL_TRIDION_PAGE_METADATA_RESORT_AREA_CODES: ContentResortAreaCodeEnum[] = [
        ContentResortAreaCodeEnum.USH
    ];

    /**
     * Resolves the resort area code configs.
     *
     * @param resortAreaCode the resort area code to use
     * @returns the resort area code config
     */
    public static resolveResortAreaCodeConfigs(
        resortAreaCode: string
    ): ResortAreaCodeConfigLogicModel | undefined {
        const operationId = "ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs";
        logger.info(`${operationId}: Entered`, { resortAreaCode }, operationId);

        const resortAreaValues = this.RESORT_AREAS_CONFIGS.find(
            (ra: ResortAreaCodeConfigLogicModel) => ra.resortAreaCode.toUpperCase() === resortAreaCode.toUpperCase()
        );

        return resortAreaValues;
    }

    /**
     * Returns a flag indicating if pages for the resort area code should include the full Tridion metadata.
     *
     * @param resortAreaCode the resort area code
     * @returns a flag indicating if pages should include the full Tridion metadata
     */
    public static includesFullTridionPageMetadata(resortAreaCode: ContentResortAreaCodeEnum): boolean {
        return this.FULL_TRIDION_PAGE_METADATA_RESORT_AREA_CODES.includes(resortAreaCode);
    }

    /**
     * Returns a flag indicating if the content contains any items which should have the schema replaced.
     *
     * @param resortAreaCode the resort area code
     * @param content the content to check
     * @returns a flag indicating if the content contains any items which should have the schema replaced
     */
    public static containsSchemaToReplace(
        resortAreaCode: ContentResortAreaCodeEnum,
        content: ContentLogicModel[]
    ): boolean {
        const operationId = "ContentResortAreaCodeUtility.containsSchemaToReplace";
        logger.info(`${operationId}: Entered`, { resortAreaCode }, operationId);

        const replacements = this.DEFAULT_SCHEMA_REPLACEMENTS;
        const resortReplacements = this.SCHEMA_REPLACEMENTS[resortAreaCode] ?? [];
        replacements.push(...resortReplacements);

        for (const contentItem of content) {
            if (replacements.includes(contentItem.schema)) {
                return true;
            }
        }
        return false;
    }
}

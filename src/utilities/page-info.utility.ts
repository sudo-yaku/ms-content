import { TransformUtility } from "@udx-node/transform-decorators";
import { TridionComponentLinkQueryResponseModel } from "@udx-node/tridion-connector";
import { TransformGroupEnum } from "../enums/transform-group.enum";
import { PageInfoDynamicPresentationNotFoundError } from "../errors";
import { logger } from "../logger";
import { PageInfoDynamicPresentationLogicModel } from "../models/logic/page-info-dynamic-presentation.logic.model";
import { PageInfoResourceEntryLogicModel } from "../models/logic/page-info-resource-entry.logic.model";
import { TridionComponentPresentationLogicModel } from "../models/logic/tridion-component-presentation.logic.model";
import { TridionComponentLogicModel } from "../models/logic/tridion-component.logic.model";
import { TridionPageLogicModel } from "../models/logic/tridion-page.logic.model";
import { TcmIdUtility } from "./tcm-id.utility";

export class PageInfoUtility {
    /**
     * Collects the dynamic component presentations on a resources page.
     *
     * Dynamic presentations carry an empty `fields` object at page level, so their resources are
     * only reachable through a follow-up `componentPresentation` query.
     *
     * @param parsedPage the parsed Tridion page content returned by `ContentTridionAdapter.getResourcesPage`
     * @returns the component and template ids needed to fetch each dynamic presentation
     */
    public static collectDynamicPresentations(parsedPage?: TridionPageLogicModel): PageInfoDynamicPresentationLogicModel[] {
        const dynamicPresentations: PageInfoDynamicPresentationLogicModel[] = [];

        for (const presentation of this.resolvePresentations(parsedPage)) {
            if (!presentation?.isDynamic) {
                continue;
            }

            dynamicPresentations.push(TransformUtility.createModel(
                PageInfoDynamicPresentationLogicModel,
                presentation,
                { groups: [TransformGroupEnum.FROM_TRIDION] }
            ));
        }

        return dynamicPresentations;
    }

    /**
     * Extracts the ordered pageinfo resources from a resources page.
     *
     * Mirrors the legacy ProxyService `MapResourceList`: resources live in each component
     * presentation's `fields.resource.embeddedValues` and are emitted in published page order, with
     * each dynamic presentation's resources spliced in at its own page position rather than appended.
     *
     * @param parsedPage the parsed Tridion page content returned by `ContentTridionAdapter.getResourcesPage`
     * @param dynamicComponents the separately fetched dynamic presentation content, keyed by component tcm id
     * @returns the extracted resources in page order, with linked values left unresolved
     */
    public static extractResources(
        parsedPage?: TridionPageLogicModel,
        dynamicComponents: Record<string, TridionComponentPresentationLogicModel | undefined> = {}
    ): PageInfoResourceEntryLogicModel[] {
        const operationId = "PageInfoUtility.extractResources";
        const entries: PageInfoResourceEntryLogicModel[] = [];

        for (const presentation of this.resolvePresentations(parsedPage)) {
            const component = this.resolvePresentationComponent(presentation, dynamicComponents);

            const embeddedValues = component?.fields?.resource?.embeddedValues;
            if (!Array.isArray(embeddedValues)) {
                continue;
            }

            for (const resource of embeddedValues) {
                const key = resource?.key?.values?.[0];
                if (!key) {
                    logger.warn("Skipping pageinfo resource with no key", { componentTcmId: component?.id }, operationId);
                    continue;
                }

                // A linked resource also carries the target's tcm id in `Values`, so the link wins.
                const linkedItemId = TcmIdUtility.parseItemId(resource?.value?.linkedComponentValues?.[0]?.id);
                if (linkedItemId !== undefined) {
                    entries.push(this.createResourceEntry({ key, linkedItemId }));
                    continue;
                }

                const value = resource?.value?.values?.[0];
                if (value === undefined || value === null) {
                    logger.warn(
                        "Skipping pageinfo resource with no value or link",
                        { key, componentTcmId: component?.id },
                        operationId
                    );
                    continue;
                }

                entries.push(this.createResourceEntry({ key, value }));
            }
        }

        return entries;
    }

    /**
     * Collects the distinct linked component item ids that need URL resolution.
     *
     * @param entries the resources extracted by {@link PageInfoUtility.extractResources}
     * @returns the unique linked component item ids
     */
    public static collectLinkedItemIds(entries: PageInfoResourceEntryLogicModel[]): number[] {
        const itemIds = new Set<number>();

        for (const entry of entries) {
            if (entry.linkedItemId !== undefined) {
                itemIds.add(entry.linkedItemId);
            }
        }

        return [...itemIds];
    }

    /**
     * Builds the flat pageinfo `ResourceList` from extracted resources and resolved component links.
     *
     * Later duplicates overwrite earlier ones, and a linked resource whose component has no published
     * URL is emitted as `null` verbatim, matching the legacy response.
     *
     * @param entries the resources extracted by {@link PageInfoUtility.extractResources}
     * @param componentLinks the aliased Tridion componentLink response keyed by `component<itemId>`
     * @returns a flat key/value object of the published resources
     */
    public static buildResourceList(
        entries: PageInfoResourceEntryLogicModel[],
        componentLinks: TridionComponentLinkQueryResponseModel = {}
    ): Record<string, string | null> {
        const resourceList: Record<string, string | null> = {};

        for (const entry of entries) {
            if (entry.linkedItemId === undefined) {
                resourceList[entry.key] = entry.value ?? null;
                continue;
            }

            resourceList[entry.key] = componentLinks[`component${entry.linkedItemId}`]?.url ?? null;
        }

        return resourceList;
    }

    /**
     * Reads the component presentations from a parsed Tridion page.
     *
     * @param parsedPage the parsed Tridion page content
     * @returns the component presentations, or an empty array when the page has none
     */
    private static resolvePresentations(parsedPage?: TridionPageLogicModel): TridionComponentPresentationLogicModel[] {
        return parsedPage?.componentPresentations ?? [];
    }

    /**
     * Resolves a static presentation locally or requires its fetched dynamic presentation.
     *
     * @param presentation the published page component presentation
     * @param dynamicComponents fetched dynamic content keyed by component TCM id
     * @returns the component whose resources can be extracted
     */
    private static resolvePresentationComponent(
        presentation: TridionComponentPresentationLogicModel | undefined,
        dynamicComponents: Record<string, TridionComponentPresentationLogicModel | undefined>
    ): TridionComponentLogicModel | undefined {
        if (!presentation?.isDynamic) {
            return presentation?.component;
        }

        const componentTcmId = presentation.component?.id ?? "";
        const component = dynamicComponents[componentTcmId]?.component;
        if (!component) {
            throw new PageInfoDynamicPresentationNotFoundError(componentTcmId);
        }

        return component;
    }

    /**
     * Transforms a validated extracted resource while preserving a valid empty literal value.
     *
     * @param source the extracted resource values
     * @param source.key the resource key
     * @param source.value the optional literal resource value
     * @param source.linkedItemId the optional linked component item id
     * @returns the transformed resource entry
     */
    private static createResourceEntry(
        source: { key: string; value?: string; linkedItemId?: number }
    ): PageInfoResourceEntryLogicModel {
        const entry = TransformUtility.createModel(
            PageInfoResourceEntryLogicModel,
            source,
            { groups: [TransformGroupEnum.FROM_TRIDION] }
        );

        if (source.value === "") {
            entry.value = source.value;
        }

        return entry;
    }
}

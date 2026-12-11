import { TransformNumberUtility } from "@udx-node/transform-decorators";
import { logger } from "../logger";
import { ComponentPresentationFieldTargetLogicModel } from "../models/logic/component-presentation-field-target.logic.model";
import { ResolvedUrlLookupLogicModel } from "../models/logic/resolved-url-lookup.logic.model";
import { TridionComponentCategoryLogicModel } from "../models/logic/tridion-component-category.logic.model";
import { TridionComponentSchemaLogicModel } from "../models/logic/tridion-component-schema.logic.model";
import { TridionComponentTemplateMetadataFieldLogicModel } from "../models/logic/tridion-component-template-metadata-field.logic.model";
import { TridionComponentTemplateLogicModel } from "../models/logic/tridion-component-template.logic.model";
import { TridionDetailedComponentFieldLogicModel } from "../models/logic/tridion-detailed-component-field.logic.model";
import { TridionFieldKeywordLogicModel } from "../models/logic/tridion-field-keyword.logic.model";
import { TridionFlattenedFieldsLogicModel } from "../models/logic/tridion-flattened-fields.logic.model";
import { TridionKeywordDetailLogicModel } from "../models/logic/tridion-keyword-detail.logic.model";
import { TridionLinkedComponentLogicModel } from "../models/logic/tridion-linked-component.logic.model";
import { TridionPageDataLogicModel } from "../models/logic/tridion-page-data.logic.model";
import { TridionPageGraphQlResponseLogicModel } from "../models/logic/tridion-page-graph-ql-response.logic.model";
import { TridionPageTemplateLogicModel } from "../models/logic/tridion-page-template.logic.model";
import { ResolvedUrlUtility } from "./resolved-url.utility";
import { TridionRichTextUtility } from "./tridion-rich-text.utility";

/**
 * Utility for converting Tridion GraphQL raw page content to the page logic model.
 */
export class TridionRawPageUtility {
    private static readonly COMPONENT_PRESENTATION_FIELD_KEYS = ["Fields", "MetadataFields"];
    private static readonly COMPONENT_PRESENTATION_MERGE_FIELD_KEYS = [
        "LastPublishedDate",
        "RevisionDate",
        "ComponentType",
        "Version",
        "Title"
    ];

    private static readonly TOP_LEVEL_INCLUDED_KEYS: Array<Extract<keyof TridionPageDataLogicModel, string>> = [
        "RevisionDate",
        "Filename",
        "LastPublishedDate",
        "PageTemplate",
        "MetadataFields",
        "ComponentPresentations",
        "Version",
        "Publication",
        "Id",
        "Title"
    ];

    private static readonly PAGE_TEMPLATE_INCLUDED_KEYS: Array<Extract<keyof TridionPageTemplateLogicModel, string>> = [
        "FileExtension",
        "RevisionDate",
        "Id",
        "Title"
    ];

    private static readonly COMPONENT_TEMPLATE_INCLUDED_KEYS: Array<Extract<keyof TridionComponentTemplateLogicModel, string>> = [
        "RevisionDate",
        "MetadataFields",
        "Id",
        "Title"
    ];

    private static readonly COMPONENT_INCLUDED_KEYS: string[] = [
        "LastPublishedDate",
        "RevisionDate",
        "Schema",
        "Fields",
        "MetadataFields",
        "Multimedia",
        "ComponentType",
        "Categories",
        "Version",
        "Id",
        "Title"
    ];

    private static readonly COMPONENT_SCHEMA_INCLUDED_KEYS: Array<Extract<keyof TridionComponentSchemaLogicModel, string>> = [
        "Folder",
        "RootElementName",
        "Publication",
        "Id",
        "Title"
    ];

    private static readonly FOLDER_INCLUDED_KEYS: string[] = [
        "PublicationId",
        "Id",
        "Title"
    ];

    private static readonly PUBLICATION_INCLUDED_KEYS: string[] = [
        "Id",
        "Title"
    ];

    private static readonly COMPONENT_CATEGORY_INCLUDED_KEYS: Array<Extract<keyof TridionComponentCategoryLogicModel, string>> = [
        "Keywords",
        "Id",
        "Title"
    ];

    private static readonly COMPONENT_FIELD_BASE_KEYS: Array<Extract<keyof TridionDetailedComponentFieldLogicModel, string>> = [
        "Name",
        "Values"
    ];

    private static readonly MULTIMEDIA_INCLUDED_KEYS: string[] = [
        "Url",
        "MimeType",
        "FileName",
        "FileExtension",
        "Size",
        "Width",
        "Height"
    ];

    private static readonly COMPONENT_FIELD_OUTPUT_KEYS: Array<Extract<keyof TridionDetailedComponentFieldLogicModel, string>> = [
        "Name",
        "Values",
        "NumericValues",
        "DateTimeValues",
        "LinkedComponentValues",
        "EmbeddedValues",
        "EmbeddedSchema",
        "FieldType",
        "CategoryName",
        "CategoryId",
        "XPath",
        "KeywordValues"
    ];

    private static readonly LINKED_COMPONENT_INCLUDED_KEYS: Array<Extract<keyof TridionLinkedComponentLogicModel, string>> = [
        "ResolvedUrl",
        "LastPublishedDate",
        "RevisionDate",
        "Schema",
        "Fields",
        "MetadataFields",
        "ComponentType",
        "Multimedia",
        "Folder",
        "Categories",
        "Version",
        "Publication",
        "OwningPublication",
        "Id",
        "Title"
    ];

    private static readonly KEYWORD_FIELD_INCLUDED_KEYS: Array<Extract<keyof TridionFieldKeywordLogicModel, string>> = [
        "IsRoot",
        "IsAbstract",
        "Description",
        "Key",
        "TaxonomyId",
        "Path",
        "RelatedKeywords",
        "ParentKeywords",
        "MetadataFields",
        "Id",
        "Title"
    ];

    private static readonly KEYWORD_DETAIL_INCLUDED_KEYS: Array<Extract<keyof TridionKeywordDetailLogicModel, string>> = [
        "IsRoot",
        "IsAbstract",
        "Description",
        "Key",
        "TaxonomyId",
        "Path",
        "RelatedKeywords",
        "ParentKeywords",
        "MetadataFields",
        "Id",
        "Title"
    ];

    private static readonly TEMPLATE_METADATA_FIELD_INCLUDED_KEYS: Array<Extract<keyof TridionComponentTemplateMetadataFieldLogicModel, string>> = [
        "Name",
        "Values",
        "EmbeddedValues",
        "FieldType",
        "KeywordValues",
        "CategoryName",
        "CategoryId"
    ];

    private static readonly KEYWORD_METADATA_DEFAULT_FIELDS: string[] = [
        "componentTemplate",
        "reviewType",
        "park",
        "land",
        "Group",
        "featureList",
        "AttractionLocation"
    ];

    /**
     * Flattens page raw content.
     *
     * @param rawContent raw page content
     * @param id page id
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @param includeFullTridionMetadata whether every Tridion key omitted by the compact format should be retained
     * @returns page response or undefined
     */
    public static flatten(
        rawContent: unknown,
        id: string,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string,
        includeFullTridionMetadata = false
    ): TridionPageGraphQlResponseLogicModel | undefined {
        const operationId = "TridionRawPageUtility.flatten";
        logger.info(`${operationId}: Entered`, { id, includeFullTridionMetadata }, operationId);

        const content = this.extractContent(rawContent);
        if (!content) {
            return undefined;
        }

        let data = this.flattenPageData(content, resolvedUrlByTcmId, currentPageUrl);
        if (includeFullTridionMetadata) {
            data = this.restoreOmittedSourceKeys(content, data) as TridionPageDataLogicModel;
        }

        return {
            id,
            schema: "Pages",
            data
        };
    }

    /**
     * Gets content from a raw-content envelope.
     *
     * @param rawContent raw Tridion page content
     * @returns content or the original value
     */
    public static extractRawContent(rawContent: unknown): unknown {
        if (!this.isRecord(rawContent)) {
            return rawContent;
        }

        const data = rawContent.data;
        let pageRawContent: unknown;
        if (this.isRecord(data) && this.isRecord(data.page)) {
            pageRawContent = data.page.rawContent;
        }

        const candidates = [
            pageRawContent,
            rawContent.rawContent,
            data
        ];

        for (const candidate of candidates) {
            if (candidate !== null && candidate !== undefined) {
                if (this.isRecord(candidate) && candidate.data !== null && candidate.data !== undefined) {
                    return candidate.data;
                }
                return candidate;
            }
        }

        return rawContent;
    }

    /**
     * Finds component presentations where fields are empty and can be loaded separately.
     *
     * @param rawContent page raw content
     * @returns component and template IDs to load
     */
    public static getEmptyComponentPresentationFields(rawContent: unknown): ComponentPresentationFieldTargetLogicModel[] {
        const content = this.extractContent(rawContent);
        if (!content) {
            return [];
        }

        const targets: ComponentPresentationFieldTargetLogicModel[] = [];
        const componentPresentations = this.extractComponentPresentations(content);

        for (const [presentationIndex, componentPresentation] of componentPresentations.entries()) {
            const component = this.recordOrUndefined(componentPresentation.Component);
            const componentTemplate = this.recordOrUndefined(componentPresentation.ComponentTemplate);
            if (!component || !componentTemplate) {
                continue;
            }

            const hasEmptyFields = this.COMPONENT_PRESENTATION_FIELD_KEYS.some((fieldKey) => this.isEmptyRecord(component[fieldKey]));
            if (!hasEmptyFields) {
                continue;
            }

            const componentId = this.extractNumericItemId(component.Id);
            const templateId = this.extractNumericItemId(componentTemplate.Id);
            if (componentId === undefined || templateId === undefined) {
                continue;
            }

            targets.push({ componentId, templateId, presentationIndex });
        }

        return targets;
    }

    /**
     * Checks whether raw page content can be parsed as a Tridion page content envelope.
     *
     * @param rawContent raw page content
     * @returns true when raw page content contains page data
     */
    public static isTridionRawPageContentEnvelopeModel(rawContent: unknown): boolean {
        return this.extractContentEnvelope(rawContent) !== undefined;
    }

    /**
     * Merges loaded component-presentation fields into a specific page component presentation.
     *
     * @param rawContent page raw content
     * @param target component-presentation target to merge
     * @param componentPresentationDetails loaded component-presentation details
     * @returns raw content with merged component-presentation fields
     */
    public static mergeComponentPresentationTargetFields(
        rawContent: unknown,
        target: ComponentPresentationFieldTargetLogicModel,
        componentPresentationDetails: unknown
    ): unknown {
        const detailContent = this.extractComponentPresentationContent(componentPresentationDetails);
        if (!detailContent) {
            return rawContent;
        }

        const component = this.recordOrUndefined(detailContent.Component);
        const componentTemplate = this.recordOrUndefined(detailContent.ComponentTemplate);
        if (typeof component?.Id !== "string" || typeof componentTemplate?.Id !== "string") {
            return rawContent;
        }

        const componentId = this.extractNumericItemId(component.Id);
        const templateId = this.extractNumericItemId(componentTemplate.Id);
        if (componentId !== target.componentId || templateId !== target.templateId) {
            return rawContent;
        }

        return this.mergeComponentPresentationFields(rawContent, {
            presentationIndex: target.presentationIndex,
            rawContent: {
                data: detailContent
            }
        });
    }

    /**
     * Merges separately loaded component-presentation fields into page raw content.
     *
     * @param rawContent page raw content
     * @param componentPresentationDetails loaded component-presentation details
     * @returns raw content with merged component-presentation fields
     */
    public static mergeComponentPresentationFields(rawContent: unknown, componentPresentationDetails: unknown): unknown {
        const content = this.extractContent(rawContent);
        if (!content) {
            return rawContent;
        }

        const detailContent = this.extractComponentPresentationContent(componentPresentationDetails);
        if (!detailContent) {
            return rawContent;
        }

        const detailComponent = this.recordOrUndefined(detailContent.Component);
        const detailTemplate = this.recordOrUndefined(detailContent.ComponentTemplate);
        if (typeof detailComponent?.Id !== "string" || typeof detailTemplate?.Id !== "string") {
            return rawContent;
        }

        const detailWrapper = this.recordOrUndefined(componentPresentationDetails);
        const presentationIndex = typeof detailWrapper?.presentationIndex === "number" ? detailWrapper.presentationIndex : undefined;
        const rawContentCopy = this.copyJsonValue(rawContent);
        const copyContent = this.extractContent(rawContentCopy);
        if (!copyContent) {
            return rawContent;
        }

        const componentPresentation = this.findComponentPresentation(
            copyContent,
            detailComponent.Id,
            detailTemplate.Id,
            presentationIndex
        );
        const component = this.recordOrUndefined(componentPresentation?.Component);
        if (!component) {
            return rawContentCopy;
        }

        this.mergeEmptyComponentFields(component, detailComponent);
        return rawContentCopy;
    }

    /**
     * Extracts linked component values from nested page content.
     *
     * @param rawContent raw page content
     * @returns linked component values
     */
    public static extractLinkedComponentValues(rawContent: unknown): unknown[] {
        const linkedComponentValues: unknown[] = [];
        this.collectLinkedComponentValues(rawContent, linkedComponentValues);
        return linkedComponentValues;
    }

    /**
     * Restores source keys that the compact page format omits, keeping every value the compact format produced.
     * Restored keys follow the source key order; keys only present in the compact result are appended.
     *
     * @param source raw Tridion value
     * @param result compact flattened value
     * @returns flattened value including omitted source keys
     */
    private static restoreOmittedSourceKeys(source: unknown, result: unknown): unknown {
        if (Array.isArray(source) && Array.isArray(result)) {
            // Arrays filtered by the compact format can no longer be aligned by index, so they are kept as-is.
            if (source.length !== result.length) {
                return result;
            }
            return result.map((entry, index) => this.restoreOmittedSourceKeys(source[index], entry));
        }

        if (!this.isRecord(source) || !this.isRecord(result)) {
            return result;
        }

        const restored: TridionFlattenedFieldsLogicModel = {};
        for (const [key, sourceValue] of Object.entries(source)) {
            if (result[key] !== undefined) {
                restored[key] = this.restoreOmittedSourceKeys(sourceValue, result[key]);
            } else if (sourceValue !== null && sourceValue !== undefined) {
                // Restored keys are Tridion metadata (folders, publications, schemas, XPaths, empty value arrays);
                // field values needing rich-text or link normalization are always produced by the compact format.
                restored[key] = this.copyJsonValue(sourceValue);
            }
        }

        for (const [key, value] of Object.entries(result)) {
            if (!(key in restored) && value !== undefined) {
                restored[key] = value;
            }
        }

        return restored;
    }

    /**
     * Extracts loaded component-presentation content from Tridion response wrappers.
     *
     * @param rawContent raw component-presentation response
     * @returns component-presentation content or undefined
     */
    private static extractComponentPresentationContent(rawContent: unknown): TridionFlattenedFieldsLogicModel | undefined {
        if (!this.isRecord(rawContent)) {
            return undefined;
        }

        const candidates = [
            rawContent,
            rawContent.data,
            rawContent.rawContent,
            this.recordOrUndefined(rawContent.rawContent)?.data
        ];

        for (const candidate of candidates) {
            if (!this.isRecord(candidate)) {
                continue;
            }

            const data = this.recordOrUndefined(candidate.data);
            if (data && this.isRecord(data.Component)) {
                return data;
            }

            if (this.isRecord(candidate.Component)) {
                return candidate;
            }
        }

        return undefined;
    }

    /**
     * Collects linked component values from nested page content.
     *
     * @param value value to inspect
     * @param linkedComponentValues collected linked component values
     */
    private static collectLinkedComponentValues(value: unknown, linkedComponentValues: unknown[]): void {
        if (Array.isArray(value)) {
            for (const entry of value) {
                this.collectLinkedComponentValues(entry, linkedComponentValues);
            }
            return;
        }

        if (!this.isRecord(value)) {
            return;
        }

        const nestedLinkedComponentValues = value.LinkedComponentValues;
        if (Array.isArray(nestedLinkedComponentValues)) {
            for (const linkedComponentValue of nestedLinkedComponentValues) {
                linkedComponentValues.push(linkedComponentValue);
            }
        }

        for (const nested of Object.values(value)) {
            if (nested !== null && typeof nested === "object" && nested !== nestedLinkedComponentValues) {
                this.collectLinkedComponentValues(nested, linkedComponentValues);
            }
        }
    }

    /**
     * Gets component presentation records from page content.
     *
     * @param content page content
     * @returns component presentation records
     */
    private static extractComponentPresentations(content: TridionFlattenedFieldsLogicModel): TridionFlattenedFieldsLogicModel[] {
        if (!Array.isArray(content.ComponentPresentations)) {
            return [];
        }

        return content.ComponentPresentations.filter((componentPresentation): componentPresentation is TridionFlattenedFieldsLogicModel =>
            this.isRecord(componentPresentation)
        );
    }

    /**
     * Gets the item ID number from a Tridion TCM ID.
     *
     * @param value source value
     * @returns item ID number or undefined
     */
    private static extractNumericItemId(value: unknown): number | undefined {
        if (typeof value !== "string") {
            return undefined;
        }

        const itemId = ResolvedUrlUtility.parseItemIdFromTcmId(value);
        if (itemId === undefined) {
            return undefined;
        }

        return TransformNumberUtility.transform(itemId);
    }

    /**
     * Finds the page component presentation that matches the loaded component presentation.
     *
     * @param content page content
     * @param componentId component TCM ID
     * @param templateId template TCM ID
     * @param presentationIndex source page component-presentation index
     * @returns matching component presentation or undefined
     */
    private static findComponentPresentation(
        content: TridionFlattenedFieldsLogicModel,
        componentId: string,
        templateId: string,
        presentationIndex?: number
    ): TridionFlattenedFieldsLogicModel | undefined {
        const componentPresentations = this.extractComponentPresentations(content);
        if (presentationIndex !== undefined) {
            const componentPresentation = componentPresentations[presentationIndex];
            const component = this.recordOrUndefined(componentPresentation?.Component);
            const componentTemplate = this.recordOrUndefined(componentPresentation?.ComponentTemplate);
            if (component?.Id === componentId && componentTemplate?.Id === templateId) {
                return componentPresentation;
            }
        }

        return componentPresentations.find((componentPresentation) => {
            const component = this.recordOrUndefined(componentPresentation.Component);
            const componentTemplate = this.recordOrUndefined(componentPresentation.ComponentTemplate);
            return component?.Id === componentId && componentTemplate?.Id === templateId;
        });
    }

    /**
     * Deep copies JSON-like raw content.
     *
     * @param value source value
     * @returns copied value
     */
    private static copyJsonValue(value: unknown): unknown {
        if (Array.isArray(value)) {
            return value.map((entry) => this.copyJsonValue(entry));
        }

        if (this.isRecord(value)) {
            const result: TridionFlattenedFieldsLogicModel = {};
            for (const [key, nestedValue] of Object.entries(value)) {
                result[key] = this.copyJsonValue(nestedValue);
            }
            return result;
        }

        return value;
    }

    /**
     * Merges loaded fields into a component only when target fields are empty.
     *
     * @param component target page component
     * @param detailComponent loaded component details
     */
    private static mergeEmptyComponentFields(
        component: TridionFlattenedFieldsLogicModel,
        detailComponent: TridionFlattenedFieldsLogicModel
    ): void {
        for (const fieldKey of this.COMPONENT_PRESENTATION_FIELD_KEYS) {
            if (this.isEmptyRecord(component[fieldKey]) && this.isRecord(detailComponent[fieldKey])) {
                component[fieldKey] = detailComponent[fieldKey];
            }
        }

        for (const fieldKey of this.COMPONENT_PRESENTATION_MERGE_FIELD_KEYS) {
            if (detailComponent[fieldKey] !== undefined && detailComponent[fieldKey] !== null) {
                component[fieldKey] = detailComponent[fieldKey];
            }
        }
    }

    /**
     * Checks whether a value is missing or an empty object.
     *
     * @param value source value
     * @returns true when the value is missing or empty
     */
    private static isEmptyRecord(value: unknown): boolean {
        return !this.isRecord(value) || Object.keys(value).length === 0;
    }

    /**
     * Extracts page content.
     *
     * @param rawContent raw page content
     * @returns page content or undefined
     */
    private static extractContent(rawContent: unknown): TridionFlattenedFieldsLogicModel | undefined {
        const envelope = this.extractContentEnvelope(rawContent);
        if (!envelope) {
            return undefined;
        }

        return this.recordOrUndefined(envelope.data);
    }

    /**
     * Extracts the content envelope from raw page content.
     *
     * @param rawContent raw page content
     * @returns content envelope or undefined
     */
    private static extractContentEnvelope(rawContent: unknown): TridionFlattenedFieldsLogicModel | undefined {
        if (!this.isRecord(rawContent)) {
            return undefined;
        }

        const data = rawContent.data;
        let pageRawContent: unknown;
        if (this.isRecord(data) && this.isRecord(data.page)) {
            pageRawContent = data.page.rawContent;
        }

        const candidates = [
            rawContent,
            data,
            rawContent.rawContent,
            pageRawContent
        ];

        for (const candidate of candidates) {
            if (this.isRecord(candidate)) {
                const candidateData = this.recordOrUndefined(candidate.data);
                if (candidateData !== undefined && this.hasPageContent(candidateData)) {
                    return candidate;
                }

                if (this.hasPageContent(candidate)) {
                    return { data: candidate };
                }
            }
        }

        return undefined;
    }

    /**
     * Checks whether parsed content contains page data.
     *
     * @param content parsed content
     * @returns true when content has page fields
     */
    private static hasPageContent(content: TridionFlattenedFieldsLogicModel): boolean {
        return this.TOP_LEVEL_INCLUDED_KEYS.some((key) => content[key] !== undefined);
    }

    /**
     * Builds page data.
     *
     * @param content page content
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @returns page data
     */
    private static flattenPageData(
        content: TridionFlattenedFieldsLogicModel,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string
    ): TridionPageDataLogicModel {
        const data = this.copyIncludedKeys(content, this.TOP_LEVEL_INCLUDED_KEYS);
        let revisionDate = "";
        if (typeof content.RevisionDate === "string") {
            revisionDate = content.RevisionDate;
        }

        if (revisionDate) {
            data.RevisionDate = revisionDate;
        }

        if (this.isRecord(data.PageTemplate)) {
            const pageTemplate = this.copyIncludedKeys(data.PageTemplate, this.PAGE_TEMPLATE_INCLUDED_KEYS);
            data.PageTemplate = this.orderKeys(pageTemplate, this.PAGE_TEMPLATE_INCLUDED_KEYS);
        }

        if (this.isRecord(data.Publication)) {
            data.Publication = this.copyPublication(data.Publication);
        }

        if (this.isRecord(data.MetadataFields)) {
            data.MetadataFields = this.copyPageMetadataFields(data.MetadataFields, resolvedUrlByTcmId, currentPageUrl);
        }

        if (Array.isArray(data.ComponentPresentations)) {
            data.ComponentPresentations = data.ComponentPresentations
                .filter((componentPresentation): componentPresentation is TridionFlattenedFieldsLogicModel =>
                    this.isRecord(componentPresentation)
                )
                .map((componentPresentation, index) => this.copyComponentPresentation(componentPresentation, index, resolvedUrlByTcmId, currentPageUrl));
        }

        return this.orderKeys(data, this.TOP_LEVEL_INCLUDED_KEYS);
    }

    /**
     * Copies included fields.
     *
     * @param value source fields
     * @param includedKeys fields to copy
     * @returns copied fields
     */
    private static copyIncludedKeys(
        value: TridionFlattenedFieldsLogicModel,
        includedKeys: string[]
    ): TridionFlattenedFieldsLogicModel {
        const result: TridionFlattenedFieldsLogicModel = {};
        for (const key of includedKeys) {
            if (value[key] !== null && value[key] !== undefined) {
                result[key] = value[key];
            }
        }
        return result;
    }

    /**
     * Copies publication fields.
     *
     * @param publication source publication
     * @returns copied publication
     */
    private static copyPublication(publication: TridionFlattenedFieldsLogicModel): TridionFlattenedFieldsLogicModel {
        const result = this.copyIncludedKeys(publication, this.PUBLICATION_INCLUDED_KEYS);
        if (result.Id === null || result.Id === undefined) {
            result.Id = "";
        }
        if (result.Title === null || result.Title === undefined) {
            result.Title = "";
        }
        return this.orderKeys(result, this.PUBLICATION_INCLUDED_KEYS);
    }

    /**
     * Copies a component presentation.
     *
     * @param componentPresentation source item
     * @param index position of the component presentation on the page
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @returns copied component presentation
     */
    private static copyComponentPresentation(
        componentPresentation: TridionFlattenedFieldsLogicModel,
        index: number,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string
    ): TridionFlattenedFieldsLogicModel {
        let componentTemplate: TridionComponentTemplateLogicModel | undefined;
        if (this.isRecord(componentPresentation.ComponentTemplate)) {
            componentTemplate = this.copyIncludedKeys(
                componentPresentation.ComponentTemplate,
                this.COMPONENT_TEMPLATE_INCLUDED_KEYS
            );
            if (this.isRecord(componentTemplate.MetadataFields)) {
                componentTemplate.MetadataFields = this.copyTemplateMetadataFields(componentTemplate.MetadataFields);
            }
            componentTemplate = this.orderKeys(componentTemplate, this.COMPONENT_TEMPLATE_INCLUDED_KEYS);
        }
        const result: TridionFlattenedFieldsLogicModel = {
            Component: this.copyComponent(componentPresentation.Component, resolvedUrlByTcmId, currentPageUrl),
            ComponentTemplate: componentTemplate,
            IsDynamic: typeof componentPresentation.IsDynamic === "boolean" ? componentPresentation.IsDynamic : undefined,
            OrderOnPage: index
        };

        if (componentPresentation.RenderedContent !== undefined) {
            const renderedContent = this.copyComponentPresentationValue(componentPresentation.RenderedContent);
            if (typeof renderedContent === "string") {
                result.RenderedContent = renderedContent;
            }
        }

        return this.orderKeys(result, ["Component", "ComponentTemplate", "RenderedContent", "IsDynamic", "OrderOnPage"]);
    }

    /**
     * Copies component data from Tridion content.
     *
     * @param value source component
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @returns copied component
     */
    private static copyComponent(
        value: unknown,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string
    ): TridionFlattenedFieldsLogicModel | undefined {
        if (!this.isRecord(value)) {
            return undefined;
        }

        const result = this.copyIncludedKeys(value, this.COMPONENT_INCLUDED_KEYS);

        if (this.isRecord(result.Schema)) {
            result.Schema = this.copyComponentSchema(result.Schema);
        }

        if (this.isRecord(result.Fields)) {
            result.Fields = this.copyComponentFields(result.Fields, resolvedUrlByTcmId, false, currentPageUrl);
        }

        if (this.isRecord(result.MetadataFields)) {
            result.MetadataFields = this.copyComponentFields(result.MetadataFields, resolvedUrlByTcmId, false, currentPageUrl);
        }

        if (Array.isArray(result.Categories)) {
            result.Categories = result.Categories
                .filter((category): category is TridionFlattenedFieldsLogicModel => this.isRecord(category))
                .map((category) => this.copyComponentCategory(category));
        }

        return this.orderKeys(result, this.COMPONENT_INCLUDED_KEYS);
    }

    /**
     * Copies the schema.
     *
     * @param schema source schema
     * @returns copied schema
     */
    private static copyComponentSchema(schema: TridionFlattenedFieldsLogicModel): TridionFlattenedFieldsLogicModel {
        const result = this.copyIncludedKeys(schema, this.COMPONENT_SCHEMA_INCLUDED_KEYS);
        result.Folder = this.isRecord(result.Folder) ? this.copyFolder(result.Folder) : this.copyFolder({});
        result.RootElementName = this.defaultValue(result.RootElementName, "");
        result.Publication = this.isRecord(result.Publication) ? this.copyPublication(result.Publication) : this.nullIfUndefined(result.Publication);
        result.Id = this.defaultValue(result.Id, "");
        result.Title = this.defaultValue(result.Title, "");
        return this.orderKeys(result, this.COMPONENT_SCHEMA_INCLUDED_KEYS);
    }

    /**
     * Copies folder fields.
     *
     * @param folder source folder
     * @returns copied folder
     */
    private static copyFolder(folder: TridionFlattenedFieldsLogicModel): TridionFlattenedFieldsLogicModel {
        const result = this.copyIncludedKeys(folder, this.FOLDER_INCLUDED_KEYS);
        result.PublicationId = this.defaultValue(result.PublicationId, "");
        result.Id = this.defaultValue(result.Id, "");
        result.Title = this.defaultValue(result.Title, "");
        return this.orderKeys(result, this.FOLDER_INCLUDED_KEYS);
    }

    /**
     * Copies a component category.
     *
     * @param category source category
     * @returns copied category
     */
    private static copyComponentCategory(category: TridionFlattenedFieldsLogicModel): TridionFlattenedFieldsLogicModel {
        const result = this.copyIncludedKeys(category, this.COMPONENT_CATEGORY_INCLUDED_KEYS);
        if (Array.isArray(result.Keywords)) {
            result.Keywords = result.Keywords.map((keyword) => this.copyKeyword(keyword));
        }
        return this.orderKeys(result, this.COMPONENT_CATEGORY_INCLUDED_KEYS);
    }

    /**
     * Copies a linked component used inside field values.
     *
     * @param value source component
     * @param includeFullLinkedComponentFields whether full linked component fields should be retained
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @param preserveEmptyKeywordValues whether empty keyword arrays should be preserved
     * @returns copied linked component
     */
    private static copyLinkedComponent(
        value: unknown,
        includeFullLinkedComponentFields: boolean,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string,
        preserveEmptyKeywordValues = false
    ): TridionLinkedComponentLogicModel | undefined {
        if (!this.isRecord(value)) {
            return undefined;
        }
        const includeLinkedComponentMetadata = includeFullLinkedComponentFields || preserveEmptyKeywordValues;
        const result: TridionLinkedComponentLogicModel = this.copyIncludedKeys(value, this.LINKED_COMPONENT_INCLUDED_KEYS);
        const resolvedUrl = this.extractResolvedUrl(value, resolvedUrlByTcmId, currentPageUrl);
        const isMultimediaComponent = this.isRecord(result.Multimedia);
        const schema = value.Schema;
        const rootElementName = this.isRecord(schema) ? schema.RootElementName : undefined;
        const shouldOmitUnresolvedUrl = rootElementName === "GDSDinningMeta" || rootElementName === "GDSShoppingMetadata";
        if (resolvedUrl !== undefined) {
            result.ResolvedUrl = resolvedUrl;
        } else if (includeFullLinkedComponentFields && !isMultimediaComponent && !shouldOmitUnresolvedUrl) {
            result.ResolvedUrl = null;
        } else {
            delete result.ResolvedUrl;
        }

        if (this.isRecord(result.Schema)) {
            result.Schema = this.copyComponentSchema(result.Schema);
        }

        if (this.isRecord(result.Fields)) {
            result.Fields = this.copyComponentFields(result.Fields, resolvedUrlByTcmId, false, currentPageUrl, preserveEmptyKeywordValues);
        }

        if (this.isRecord(result.MetadataFields)) {
            result.MetadataFields = this.copyPageMetadataFields(result.MetadataFields, resolvedUrlByTcmId, currentPageUrl, preserveEmptyKeywordValues);
        }

        if (this.isRecord(result.Multimedia)) {
            const multimedia = this.copyIncludedKeys(result.Multimedia, this.MULTIMEDIA_INCLUDED_KEYS);
            result.Multimedia = this.orderKeys(multimedia, this.MULTIMEDIA_INCLUDED_KEYS);
        } else {
            delete result.Multimedia;
        }

        if (includeLinkedComponentMetadata && this.isRecord(result.Folder)) {
            result.Folder = this.copyFolder(result.Folder);
        }

        if (includeLinkedComponentMetadata && Array.isArray(result.Categories)) {
            result.Categories = result.Categories
                .filter((category): category is TridionFlattenedFieldsLogicModel => this.isRecord(category))
                .map((category) => this.copyComponentCategory(category));
        }

        if (includeLinkedComponentMetadata && this.isRecord(result.Publication)) {
            result.Publication = this.copyPublication(result.Publication);
        }

        if (includeLinkedComponentMetadata && this.isRecord(result.OwningPublication)) {
            result.OwningPublication = this.copyPublication(result.OwningPublication);
        }

        if (!includeLinkedComponentMetadata) {
            delete result.Folder;
            delete result.Categories;
            delete result.Publication;
            delete result.OwningPublication;
        }

        return this.orderKeys(result, this.LINKED_COMPONENT_INCLUDED_KEYS);
    }

    /**
     * Copies linked components from field values.
     *
     * @param linkedComponents source linked components
     * @param includeFullLinkedComponentFields whether full linked component fields should be retained
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @param preserveEmptyKeywordValues whether empty keyword arrays should be preserved
     * @returns copied linked components
     */
    private static copyLinkedComponents(
        linkedComponents: unknown[],
        includeFullLinkedComponentFields: boolean,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string,
        preserveEmptyKeywordValues = false
    ): TridionLinkedComponentLogicModel[] {
        return linkedComponents
            .map((component) => this.copyLinkedComponent(
                component,
                includeFullLinkedComponentFields,
                resolvedUrlByTcmId,
                currentPageUrl,
                preserveEmptyKeywordValues
            ))
            .filter((component): component is TridionLinkedComponentLogicModel => component !== undefined);
    }

    /**
     * Copies page metadata fields by Tridion field name.
     *
     * @param fields source fields
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @param preserveEmptyKeywordValues whether empty keyword arrays should be preserved
     * @returns copied fields
     */
    private static copyPageMetadataFields(
        fields: TridionFlattenedFieldsLogicModel,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string,
        preserveEmptyKeywordValues = false
    ): TridionFlattenedFieldsLogicModel {
        const result: TridionFlattenedFieldsLogicModel = {};
        for (const [fieldName, field] of Object.entries(fields)) {
            result[fieldName] = this.copyPageMetadataField(field, fieldName, resolvedUrlByTcmId, currentPageUrl, preserveEmptyKeywordValues);
        }
        return result;
    }

    /**
     * Copies a page metadata field.
     *
     * @param field source field
     * @param fieldName metadata field name
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @param preserveEmptyKeywordValues whether empty keyword arrays should be preserved
     * @returns copied field
     */
    private static copyPageMetadataField(
        field: unknown,
        fieldName: string,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string,
        preserveEmptyKeywordValues = false
    ): unknown {
        if (!this.isRecord(field)) {
            return field;
        }

        const result = this.copyIncludedKeys(field, this.COMPONENT_FIELD_BASE_KEYS);
        if (typeof result.Name !== "string") {
            result.Name = fieldName;
        }
        if (Array.isArray(result.Values)) {
            result.Values = this.copyStringValues(result.Values, result.Name, resolvedUrlByTcmId);
        } else {
            result.Values = [];
        }
        if (Array.isArray(field.NumericValues)) {
            result.NumericValues = field.NumericValues;
        } else {
            result.NumericValues = [];
        }
        if (Array.isArray(field.DateTimeValues)) {
            result.DateTimeValues = field.DateTimeValues;
        } else {
            result.DateTimeValues = [];
        }
        if (Array.isArray(field.LinkedComponentValues)) {
            result.LinkedComponentValues = this.copyLinkedComponents(
                field.LinkedComponentValues,
                true,
                resolvedUrlByTcmId,
                currentPageUrl,
                preserveEmptyKeywordValues
            );
        } else {
            result.LinkedComponentValues = [];
        }

        if (Array.isArray(field.EmbeddedValues) && field.EmbeddedValues.length > 0) {
            result.EmbeddedValues = field.EmbeddedValues.map((embeddedValue: unknown) =>
                this.isRecord(embeddedValue) ?
                    this.copyPageMetadataFields(embeddedValue, resolvedUrlByTcmId, currentPageUrl, preserveEmptyKeywordValues) :
                    embeddedValue
            );
        }

        if (this.isRecord(field.EmbeddedSchema)) {
            result.EmbeddedSchema = this.copyPageMetadataEmbeddedSchema(field.EmbeddedSchema);
        }

        result.FieldType = this.defaultValue(field.FieldType, 0);
        if (field.CategoryName !== undefined && field.CategoryName !== null) {
            result.CategoryName = field.CategoryName;
        }
        if (field.CategoryId !== undefined && field.CategoryId !== null) {
            result.CategoryId = field.CategoryId;
        }
        if (field.XPath !== undefined) {
            result.XPath = this.nullIfUndefined(field.XPath);
        }
        if (this.shouldCopyKeywordValues(field)) {
            result.KeywordValues = field.KeywordValues.map((keyword) => this.copyKeyword(keyword));
        } else {
            result.KeywordValues = [];
        }

        return this.orderKeys(result, this.COMPONENT_FIELD_OUTPUT_KEYS);
    }

    /**
     * Copies a page metadata embedded schema.
     *
     * @param schema source schema
     * @returns copied schema
     */
    private static copyPageMetadataEmbeddedSchema(schema: TridionFlattenedFieldsLogicModel): TridionFlattenedFieldsLogicModel {
        const result = this.copyComponentSchema(schema);
        result.Folder = this.copyPageMetadataFolder(result.Folder);
        result.RootElementName = this.defaultValue(result.RootElementName, "");
        result.Publication = this.copyPageMetadataPublication(result.Publication);
        result.Id = this.defaultValue(result.Id, "");
        result.Title = this.defaultValue(result.Title, "");
        return result;
    }

    /**
     * Copies an embedded schema folder.
     *
     * @param folder source folder
     * @returns copied folder
     */
    private static copyPageMetadataFolder(folder: unknown): TridionFlattenedFieldsLogicModel {
        const result = this.recordOrEmpty(folder);
        result.PublicationId = this.defaultValue(result.PublicationId, "");
        result.Id = this.defaultValue(result.Id, "");
        result.Title = this.defaultValue(result.Title, "");
        return this.orderKeys(result, this.FOLDER_INCLUDED_KEYS);
    }

    /**
     * Copies an embedded schema publication.
     *
     * @param publication source publication
     * @returns copied publication
     */
    private static copyPageMetadataPublication(publication: unknown): TridionFlattenedFieldsLogicModel {
        const result = this.recordOrEmpty(publication);
        result.Id = this.defaultValue(result.Id, "");
        result.Title = this.defaultValue(result.Title, "");
        return this.orderKeys(result, this.PUBLICATION_INCLUDED_KEYS);
    }

    /**
     * Copies component fields by Tridion field name.
     *
     * @param fields source fields
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param includeMetadataDefaults keep legacy metadata defaults
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @param preserveEmptyKeywordValues whether empty keyword arrays should be preserved
     * @returns copied fields
     */
    private static copyComponentFields(
        fields: TridionFlattenedFieldsLogicModel,
        resolvedUrlByTcmId: ResolvedUrlLookupLogicModel | undefined,
        includeMetadataDefaults: boolean,
        currentPageUrl?: string,
        preserveEmptyKeywordValues = false
    ): TridionFlattenedFieldsLogicModel {
        const result: TridionFlattenedFieldsLogicModel = {};
        for (const [fieldName, field] of Object.entries(fields)) {
            result[fieldName] = this.copyComponentField(field, resolvedUrlByTcmId, includeMetadataDefaults, currentPageUrl, preserveEmptyKeywordValues);
        }
        return result;
    }

    /**
     * Copies a single Tridion component field.
     *
     * @param field source field
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param includeMetadataDefaults keep legacy metadata defaults
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @param preserveKeywordMetadataDefaults whether keyword metadata defaults should be retained
     * @returns copied field
     */
    private static copyComponentField(
        field: unknown,
        resolvedUrlByTcmId: ResolvedUrlLookupLogicModel | undefined,
        includeMetadataDefaults: boolean,
        currentPageUrl?: string,
        preserveKeywordMetadataDefaults?: boolean
    ): unknown {
        if (!this.isRecord(field)) {
            return field;
        }

        const result = this.copyIncludedKeys(field, this.COMPONENT_FIELD_BASE_KEYS);
        if (typeof result.Name !== "string") {
            result.Name = "";
        }
        if (Array.isArray(result.Values)) {
            result.Values = this.copyStringValues(result.Values, result.Name, resolvedUrlByTcmId);
        } else {
            result.Values = [];
        }
        if (includeMetadataDefaults || (Array.isArray(field.NumericValues) && (preserveKeywordMetadataDefaults || field.NumericValues.length > 0))) {
            result.NumericValues = this.arrayOrEmpty(field.NumericValues);
        }
        if (includeMetadataDefaults ||
            (Array.isArray(field.DateTimeValues) && (preserveKeywordMetadataDefaults || field.DateTimeValues.length > 0))) {
            result.DateTimeValues = this.arrayOrEmpty(field.DateTimeValues);
        }
        if (Array.isArray(field.LinkedComponentValues) &&
            (includeMetadataDefaults || preserveKeywordMetadataDefaults || field.LinkedComponentValues.length > 0)) {
            result.LinkedComponentValues = this.copyLinkedComponents(
                field.LinkedComponentValues,
                false,
                resolvedUrlByTcmId,
                currentPageUrl,
                preserveKeywordMetadataDefaults
            );
        } else if (includeMetadataDefaults) {
            result.LinkedComponentValues = [];
        }

        if (Array.isArray(field.EmbeddedValues) && (includeMetadataDefaults || field.EmbeddedValues.length > 0)) {
            result.EmbeddedValues = field.EmbeddedValues.map((embeddedValue: unknown) =>
                this.isRecord(embeddedValue) ?
                    this.copyComponentFields(
                        embeddedValue,
                        resolvedUrlByTcmId,
                        includeMetadataDefaults,
                        currentPageUrl,
                        preserveKeywordMetadataDefaults
                    ) :
                    embeddedValue
            );
        }

        if ((includeMetadataDefaults || preserveKeywordMetadataDefaults) && this.isRecord(field.EmbeddedSchema)) {
            result.EmbeddedSchema = this.copyComponentSchema(field.EmbeddedSchema);
        }
        result.FieldType = this.defaultValue(field.FieldType, 0);
        if (field.CategoryName !== undefined && field.CategoryName !== null) {
            result.CategoryName = this.nullIfUndefined(field.CategoryName);
        }
        if (field.CategoryId !== undefined && field.CategoryId !== null) {
            result.CategoryId = this.nullIfUndefined(field.CategoryId);
        }
        if (preserveKeywordMetadataDefaults && field.XPath !== undefined) {
            result.XPath = this.nullIfUndefined(field.XPath);
        }

        this.copyComponentFieldKeywordValues(result, field, preserveKeywordMetadataDefaults);

        return this.orderKeys(result, this.COMPONENT_FIELD_OUTPUT_KEYS);
    }

    /**
     * Copies keyword values for a component field when they should be retained.
     *
     * @param result copied field result
     * @param field source field
     * @param preserveKeywordMetadataDefaults whether keyword metadata defaults should be retained
     */
    private static copyComponentFieldKeywordValues(
        result: TridionFlattenedFieldsLogicModel,
        field: TridionFlattenedFieldsLogicModel,
        preserveKeywordMetadataDefaults?: boolean
    ): void {
        if (!this.shouldCopyKeywordValues(field, preserveKeywordMetadataDefaults)) {
            return;
        }

        const shouldIncludeKeywordMetadataDefaults = typeof result.Name === "string" &&
            TridionRawPageUtility.KEYWORD_METADATA_DEFAULT_FIELDS.includes(result.Name);

        result.KeywordValues = this.copyFieldKeywords(
            field.KeywordValues,
            shouldIncludeKeywordMetadataDefaults,
            preserveKeywordMetadataDefaults || result.Name === "Group"
        );
    }

    /**
     * Checks whether keyword values should be included for a field.
     *
     * @param field source field
     * @param preserveEmptyKeywordValues whether empty keyword arrays should be preserved
     * @returns true when keywords should be copied
     */
    private static shouldCopyKeywordValues(
        field: TridionFlattenedFieldsLogicModel,
        preserveEmptyKeywordValues = false
    ): field is TridionFlattenedFieldsLogicModel & { KeywordValues: unknown[] } {
        if (!Array.isArray(field.KeywordValues)) {
            return false;
        }

        if (field.KeywordValues.length > 0 || preserveEmptyKeywordValues) {
            return true;
        }

        return field.FieldType !== 5 && field.FieldType !== 6;
    }

    /**
     * Copies keyword data used by component fields.
     *
     * @param keyword source keyword
     * @param includeMetadataDefaults keep legacy metadata defaults
     * @param includeKeywordDetails keep keyword taxonomy/path defaults
     * @returns copied keyword
     */
    private static copyFieldKeyword(
        keyword: unknown,
        includeMetadataDefaults: boolean,
        includeKeywordDetails: boolean
    ): TridionFieldKeywordLogicModel | undefined {
        if (!this.isRecord(keyword)) {
            return undefined;
        }

        const result = this.copyIncludedKeys(keyword, this.KEYWORD_FIELD_INCLUDED_KEYS);
        result.IsRoot = this.defaultValue(result.IsRoot, "");
        result.IsAbstract = this.defaultValue(result.IsAbstract, "");
        result.Description = this.defaultValue(result.Description, "");
        result.Key = this.defaultValue(result.Key, "");
        if (includeKeywordDetails) {
            result.TaxonomyId = this.defaultValue(result.TaxonomyId, "");
            result.Path = this.defaultValue(result.Path, "");
            result.RelatedKeywords = this.arrayOrEmpty(result.RelatedKeywords);
        } else {
            delete result.TaxonomyId;
            delete result.Path;
            delete result.RelatedKeywords;
        }
        result.ParentKeywords = this.arrayOrEmpty(result.ParentKeywords);
        result.MetadataFields = this.copyKeywordMetadataFields(result.MetadataFields, includeMetadataDefaults);
        result.Id = this.defaultValue(result.Id, "");
        result.Title = this.defaultValue(result.Title, "");
        return this.orderKeys(result, this.KEYWORD_FIELD_INCLUDED_KEYS);
    }

    /**
     * Copies keyword values from component fields.
     *
     * @param keywords source keywords
     * @param includeMetadataDefaults keep legacy metadata defaults
     * @param includeKeywordDetails keep keyword taxonomy/path defaults
     * @returns copied keywords
     */
    private static copyFieldKeywords(
        keywords: unknown[],
        includeMetadataDefaults = false,
        includeKeywordDetails = false
    ): TridionFieldKeywordLogicModel[] {
        return keywords
            .map((keyword) => this.copyFieldKeyword(keyword, includeMetadataDefaults, includeKeywordDetails))
            .filter((keyword): keyword is TridionFieldKeywordLogicModel => keyword !== undefined);
    }

    /**
     * Copies keyword metadata fields.
     *
     * @param metadataFields source keyword metadata fields
     * @param includeMetadataDefaults keep legacy metadata defaults
     * @returns copied keyword metadata fields
     */
    private static copyKeywordMetadataFields(
        metadataFields: unknown,
        includeMetadataDefaults: boolean
    ): TridionFlattenedFieldsLogicModel {
        return this.isRecord(metadataFields) ? this.copyComponentFields(metadataFields, undefined, includeMetadataDefaults, undefined, true) : {};
    }

    /**
     * Copies keyword details.
     *
     * @param keyword source keyword
     * @returns copied keyword
     */
    private static copyKeyword(keyword: unknown): unknown {
        if (!this.isRecord(keyword)) {
            return keyword;
        }

        const result = this.copyIncludedKeys(keyword, this.KEYWORD_DETAIL_INCLUDED_KEYS);
        result.IsRoot = this.defaultValue(result.IsRoot, "");
        result.IsAbstract = this.defaultValue(result.IsAbstract, "");
        result.Description = this.defaultValue(result.Description, "");
        result.Key = this.defaultValue(result.Key, "");
        result.TaxonomyId = this.defaultValue(result.TaxonomyId, "");
        result.Path = this.defaultValue(result.Path, "");
        result.RelatedKeywords = this.arrayOrEmpty(result.RelatedKeywords);
        result.ParentKeywords = this.arrayOrEmpty(result.ParentKeywords);
        result.MetadataFields = this.copyKeywordMetadataFields(result.MetadataFields, true);
        result.Id = this.defaultValue(result.Id, "");
        result.Title = this.defaultValue(result.Title, "");
        return this.orderKeys(result, this.KEYWORD_DETAIL_INCLUDED_KEYS);
    }

    /**
     * Extracts the resolved URL for a linked component.
     *
     * @param component source linked component
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @param currentPageUrl current page URL used for GDS placeholder links
     * @returns resolved URL or undefined
     */
    private static extractResolvedUrl(
        component: TridionFlattenedFieldsLogicModel,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel,
        currentPageUrl?: string
    ): string | undefined {
        const schema = component.Schema;
        const rootElementName = this.isRecord(schema) ? schema.RootElementName : undefined;
        const isGdsGlobalPlaceHolder = rootElementName === "GDSPlaceHolder" && component.Title === "GDS Place Holder Component - Global";
        if (isGdsGlobalPlaceHolder && currentPageUrl) {
            return currentPageUrl;
        }

        if (resolvedUrlByTcmId && typeof component.Id === "string") {
            const mapped = resolvedUrlByTcmId[component.Id];
            if (typeof mapped === "string" && mapped.length > 0) {
                return mapped;
            }
        }

        if (rootElementName === "GDSPlaceHolder" && currentPageUrl) {
            return currentPageUrl;
        }

        if (typeof component.ResolvedUrl === "string") {
            return component.ResolvedUrl;
        }

        return undefined;
    }

    /**
     * Copies component template metadata fields.
     *
     * @param metadataFields source metadata fields
     * @returns copied metadata fields
     */
    private static copyTemplateMetadataFields(
        metadataFields: TridionFlattenedFieldsLogicModel
    ): TridionFlattenedFieldsLogicModel {
        const result: TridionFlattenedFieldsLogicModel = {};
        for (const [fieldName, field] of Object.entries(metadataFields)) {
            result[fieldName] = this.copyTemplateMetadataField(field);
        }
        return result;
    }

    /**
     * Copies a component template metadata field.
     *
     * @param field source metadata field
     * @returns copied metadata field
     */
    private static copyTemplateMetadataField(field: unknown): unknown {
        if (!this.isRecord(field)) {
            return field;
        }

        const result = this.copyIncludedKeys(field, this.TEMPLATE_METADATA_FIELD_INCLUDED_KEYS);
        if (typeof result.Name !== "string") {
            result.Name = "";
        }

        result.Values = this.normalizeStringValues(this.arrayOrEmpty(field.Values));

        if (Array.isArray(field.NumericValues) && field.NumericValues.length > 0) {
            result.NumericValues = field.NumericValues;
        }

        const embeddedValues = field.EmbeddedValues;
        if (Array.isArray(embeddedValues)) {
            result.EmbeddedValues = embeddedValues.map((embeddedValue: unknown) =>
                this.isRecord(embeddedValue) ? this.copyTemplateMetadataFields(embeddedValue) : embeddedValue
            );
        }

        result.FieldType = this.defaultValue(field.FieldType, 0);
        result.KeywordValues = Array.isArray(field.KeywordValues) ? this.copyFieldKeywords(field.KeywordValues) : [];

        return this.orderKeys(result, this.TEMPLATE_METADATA_FIELD_INCLUDED_KEYS);
    }

    /**
     * Copies nested component presentation values.
     *
     * @param value source value
     * @returns copied value
     */
    private static copyComponentPresentationValue(value: unknown): unknown {
        if (Array.isArray(value)) {
            return value.map((item) => this.copyComponentPresentationValue(item));
        }

        if (this.isRecord(value)) {
            return this.copyComponentPresentationRecord(value);
        }

        return value;
    }

    /**
     * Copies a component presentation record value.
     *
     * @param value source record
     * @returns copied record
     */
    private static copyComponentPresentationRecord(value: TridionFlattenedFieldsLogicModel): TridionFlattenedFieldsLogicModel {
        const result: TridionFlattenedFieldsLogicModel = {};
        for (const [key, nestedValue] of Object.entries(value)) {
            result[key] = this.copyComponentPresentationValue(nestedValue);
        }
        return result;
    }

    /**
     * Reorders known keys while preserving unknown keys.
     *
     * @param value source record
     * @param orderedKeys keys in desired output order
     * @returns reordered record
     */
    private static orderKeys(
        value: TridionFlattenedFieldsLogicModel,
        orderedKeys: string[]
    ): TridionFlattenedFieldsLogicModel {
        const sourceEntries = Object.entries(value);
        const sourceEntryByKey = new Map(sourceEntries);

        for (const key of Object.keys(value)) {
            delete value[key];
        }

        const orderedEntries = orderedKeys
            .filter((key) => sourceEntryByKey.has(key))
            .map((key) => [key, sourceEntryByKey.get(key)]);
        Object.assign(value, Object.fromEntries(orderedEntries));

        const remainingEntries = sourceEntries.filter(([entryKey]) => !orderedKeys.includes(entryKey));
        Object.assign(value, Object.fromEntries(remainingEntries));

        return value;
    }

    /**
     * Copies string field values.
     *
     * @param values field values
     * @param fieldName field name
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @returns copied values
     */
    private static copyStringValues(
        values: unknown[],
        fieldName: unknown,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel
    ): unknown[] {
        if (fieldName === "description" || fieldName === "shortDescription") {
            return values.map((value) =>
                this.normalizeStringValue(value, resolvedUrlByTcmId)
            );
        }

        return this.normalizeStringValues(values, resolvedUrlByTcmId);
    }

    /**
     * Normalizes string field values.
     *
     * @param values field values
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @returns normalized values
     */
    private static normalizeStringValues(
        values: unknown[],
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel
    ): unknown[] {
        return values.map((value) => this.normalizeStringValue(value, resolvedUrlByTcmId));
    }

    /**
     * Normalizes a string field value.
     *
     * @param value field value
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @returns normalized value
     */
    private static normalizeStringValue(
        value: unknown,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel
    ): unknown {
        if (typeof value !== "string") {
            return value;
        }

        return this.normalizeRichTextAnchorTags(
            TridionRichTextUtility.stripRedundantNamespace(value, false)
                .replaceAll("\\'", "'")
                .replaceAll("\\\"", "\""),
            resolvedUrlByTcmId
        );
    }

    /**
     * Normalizes Tridion xlink anchors.
     *
     * @param value string value
     * @param resolvedUrlByTcmId resolved URLs by tcm id
     * @returns value with normalized anchors
     */
    private static normalizeRichTextAnchorTags(
        value: string,
        resolvedUrlByTcmId?: ResolvedUrlLookupLogicModel
    ): string {
        const shouldRemoveNamespaceAttributes = /\sxlink:href="[^"]+"/.test(value);
        const containsAnchorTag = /<a\b/.test(value);
        const normalizedValue = value.replace(/<a\b([^>]*)>/g, (_match, attributes: string) => {
            const xlinkHrefMatch = /\sxlink:href="([^"]+)"/.exec(attributes);
            if (!xlinkHrefMatch) {
                const normalizedAttributes = shouldRemoveNamespaceAttributes ?
                    attributes
                        .replace(/\sxmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, "  ")
                        .replace(/\sxmlns:xlink="http:\/\/www\.w3\.org\/1999\/xlink"/g, "")
                        .replace(/\sxlink:title="[^"]*"/g, "") :
                    attributes;
                return `<a${normalizedAttributes}>`;
            }

            const resolvedHref = resolvedUrlByTcmId?.[xlinkHrefMatch[1]];
            const href = typeof resolvedHref === "string" && resolvedHref.length > 0 ? resolvedHref : xlinkHrefMatch[1];
            const titleMatch = /\stitle="([^"]*)"/.exec(attributes);
            const titleAttribute = titleMatch ? ` title="${titleMatch[1]}"` : "";

            return `<a${titleAttribute}     href="${href}" target="_self">`;
        });

        return containsAnchorTag ?
            normalizedValue.replace(/<br\s+xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"\s*\/>/g, "<br   />") :
            normalizedValue;
    }

    /**
     * Returns a fallback when a value is null or undefined.
     *
     * @param value source value
     * @param fallback fallback value
     * @returns source or fallback value
     */
    private static defaultValue(value: unknown, fallback: unknown): unknown {
        if (value !== null && value !== undefined) {
            return value;
        }
        return fallback;
    }

    /**
     * Returns source value or null when it is undefined.
     *
     * @param value source value
     * @returns source value, explicit null for undefined
     */
    private static nullIfUndefined<T>(value: T | undefined): T | null {
        return value === undefined ? null : value;
    }

    /**
     * Returns an array value or an empty array.
     *
     * @param value source value
     * @returns source array or empty array
     */
    private static arrayOrEmpty(value: unknown): unknown[] {
        return Array.isArray(value) ? value : [];
    }

    /**
     * Returns a record value or an empty record.
     *
     * @param value source value
     * @returns source record or empty record
     */
    private static recordOrEmpty(value: unknown): TridionFlattenedFieldsLogicModel {
        return this.isRecord(value) ? value : {};
    }

    /**
     * Returns a record value or undefined.
     *
     * @param value source value
     * @returns source record or undefined
     */
    private static recordOrUndefined(value: unknown): TridionFlattenedFieldsLogicModel | undefined {
        return this.isRecord(value) ? value : undefined;
    }

    /**
     * Determines whether a value is a non-null object record.
     *
     * @param value source value
     * @returns true when the value is a record
     */
    private static isRecord(value: unknown): value is TridionFlattenedFieldsLogicModel {
        return value !== null && typeof value === "object" && !Array.isArray(value);
    }
}

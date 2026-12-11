import { THROW_ERROR, TransformBoolean, TransformObject } from "@udx-node/transform-decorators";
import { Exclude, Expose, Type } from "class-transformer";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { TridionComponentTemplateLogicModel } from "./tridion-component-template.logic.model";
import { TridionComponentLogicModel } from "./tridion-component.logic.model";
import { TridionFlattenedFieldsLogicModel } from "./tridion-flattened-fields.logic.model";

/**
 * The subset of a published Tridion component presentation the pageinfo transforms depend on.
 */
@Exclude()
export class TridionComponentPresentationLogicModel extends TridionFlattenedFieldsLogicModel {
    @Expose()
    @TransformObject("Component", () => TridionComponentLogicModel, THROW_ERROR, [TransformGroupEnum.FROM_TRIDION])
    @Type(() => TridionComponentLogicModel)
    public component: TridionComponentLogicModel;

    @Expose()
    @TransformObject("ComponentTemplate", () => TridionComponentTemplateLogicModel, undefined, [TransformGroupEnum.FROM_TRIDION])
    @Type(() => TridionComponentTemplateLogicModel)
    public componentTemplate?: TridionComponentTemplateLogicModel;

    /**
     * Parent page data.
     */
    @Expose()
    @Type(() => TridionFlattenedFieldsLogicModel)
    public Page?: TridionFlattenedFieldsLogicModel | null;

    /**
     * Dynamic component flag.
     */
    @Expose()
    public IsDynamic?: boolean;

    /**
     * Component order on page.
     */
    @Expose()
    public OrderOnPage?: number;

    /**
     * Conditions.
     */
    @Expose()
    public Conditions?: unknown;

    /**
     * Target group conditions.
     */
    @Expose()
    public TargetGroupConditions?: unknown;

    /**
     * Rendered content.
     */
    @Expose()
    public RenderedContent?: string | null;

    /**
     * Extension data.
     */
    @Expose()
    public ExtensionData?: unknown;

    /**
     * When true the page omits `component.fields` and the resources must be fetched with a
     * follow-up `componentPresentation` query.
     */
    @Expose()
    @TransformBoolean("IsDynamic", false, [TransformGroupEnum.FROM_TRIDION])
    public isDynamic: boolean;
}

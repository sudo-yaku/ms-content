import { Exclude, Expose, Type } from "class-transformer";
import { TridionKeywordDetailLogicModel } from "./tridion-keyword-detail.logic.model";

/**
 * Category assigned to a Tridion component.
 */
@Exclude()
export class TridionComponentCategoryLogicModel {
    /**
     * Category keywords.
     */
    @Expose()
    @Type(() => TridionKeywordDetailLogicModel)
    public Keywords?: TridionKeywordDetailLogicModel[];

    /**
     * Category publication ID.
     */
    @Expose()
    public PublicationId?: string | null;

    /**
     * Category publication.
     */
    @Expose()
    public Publication?: unknown;

    /**
     * Category owning publication.
     */
    @Expose()
    public OwningPublication?: unknown;

    /**
     * Category ID.
     */
    @Expose()
    public Id?: string;

    /**
     * Category title.
     */
    @Expose()
    public Title?: string;

    /**
     * Extension data.
     */
    @Expose()
    public ExtensionData?: unknown;
}

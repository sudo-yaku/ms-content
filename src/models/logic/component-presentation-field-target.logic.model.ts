import { Exclude, Expose } from "class-transformer";

/**
 * Identifies a page component presentation that needs field data loaded separately.
 */
@Exclude()
export class ComponentPresentationFieldTargetLogicModel {
    /**
     * Component item ID.
     */
    @Expose()
    public componentId: number;

    /**
     * Component template item ID.
     */
    @Expose()
    public templateId: number;

    /**
     * Index of the component presentation in the source page payload.
     */
    @Expose()
    public presentationIndex: number;
}

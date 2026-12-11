import { Exclude, Expose, Type } from "class-transformer";
import { TridionRawComponentMultimediaLogicModel } from "./tridion-raw-component-multimedia.logic.model";
import { TridionRawComponentSchemaLogicModel } from "./tridion-raw-component-schema.logic.model";
import { TridionRawFieldLogicModel } from "./tridion-raw-field.logic.model";
/**
 * GraphQL connector shape inside
 */
@Exclude()
export class TridionRawComponentLogicModel {
    @Expose()
    public Id?: string;

    @Expose()
    @Type(() => TridionRawComponentSchemaLogicModel)
    public Schema?: TridionRawComponentSchemaLogicModel;

    @Expose()
    @Type(() => TridionRawFieldLogicModel)
    public Fields?: TridionRawFieldLogicModel;

    @Expose()
    @Type(() => TridionRawFieldLogicModel)
    public MetadataFields?: TridionRawFieldLogicModel;

    @Expose()
    @Type(() => TridionRawComponentMultimediaLogicModel)
    public Multimedia?: TridionRawComponentMultimediaLogicModel;

    /**
     * Optional URL-resolution hint exposed by the REST envelope.
     */
    @Expose()
    public ResolvedUrl?: string;
}

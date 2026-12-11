import { Exclude, Expose, Type } from "class-transformer";
import { TridionRawComponentLogicModel } from "./tridion-raw-component.logic.model";

/**
 * Envelope shape produced by the Tridion GraphQL connector at
 * componentPresentations.edges[].node.rawContent.data.
 *
 */
@Exclude()
export class TridionRawContentEnvelopeLogicModel {
    @Expose()
    @Type(() => TridionRawComponentLogicModel)
    public Component?: TridionRawComponentLogicModel;
}

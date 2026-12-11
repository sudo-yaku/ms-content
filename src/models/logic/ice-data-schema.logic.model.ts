import { Exclude, Expose } from "class-transformer";

@Exclude()
export class IceDataSchemaLogicModel {
    @Expose()
    public Title: string;

    @Expose()
    public Id: string;
}

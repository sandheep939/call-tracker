import { createCrudService } from "@/services/crud.service";
import type {
  CreateUserInput,
  UpdateUserInput,
  User
} from "@call-tracker/entities/example";

import { referenceApiPaths } from "#example/api-paths";

export const userApi = createCrudService<
  User,
  CreateUserInput,
  UpdateUserInput
>(referenceApiPaths.users);

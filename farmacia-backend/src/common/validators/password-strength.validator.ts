import { registerDecorator, ValidationArguments, ValidationOptions } from 'class-validator';

export type PasswordStrength = 'debil' | 'intermedia' | 'fuerte';

export function getPasswordStrength(password: string): PasswordStrength {
  if (!password || password.length < 8) return 'debil';

  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const categories = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;

  if (password.length >= 10 && categories >= 3) return 'fuerte';
  if (password.length >= 8 && categories >= 2) return 'intermedia';
  return 'debil';
}

export function IsPasswordStrong(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isPasswordStrong',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          return typeof value === 'string' && getPasswordStrength(value) !== 'debil';
        },
        defaultMessage(args: ValidationArguments) {
          const value = typeof args.value === 'string' ? args.value : '';
          const strength = getPasswordStrength(value);
          return `La contraseña es ${strength}. Debe tener al menos 8 caracteres y combinar letras, números o símbolos (nivel intermedia o fuerte).`;
        },
      },
    });
  };
}

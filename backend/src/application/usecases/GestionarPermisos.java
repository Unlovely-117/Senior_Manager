package application.usecases;

import domain.RepositorioPermisos;
import domain.entities.Permiso;
import domain.entities.Rol;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Use case for administrator-only complete permission configuration updates. */
public final class GestionarPermisos {
    private static final List<String> CONFIGURABLE_PROFESSIONAL_KEYS = List.of(
        "PACIENTES/READ", "PACIENTES/CREATE", "PACIENTES/UPDATE", "PACIENTES/HISTORY_READ",
        "ANTECEDENTES/READ", "ANTECEDENTES/CREATE", "ANTECEDENTES/UPDATE",
        "CITAS/READ", "CITAS/CREATE", "CITAS/UPDATE",
        "EJERCICIOS/READ", "EJERCICIOS/CREATE",
        "ENFERMEDADES/READ", "ENFERMEDADES/CREATE",
        "SESIONES/READ", "SESIONES/CREATE", "SESIONES/UPDATE",
        "CUIDADO_DIARIO/READ", "CUIDADO_DIARIO/CREATE"
    );
    private static final List<String> CONFIGURABLE_CAREGIVER_KEYS = List.of(
        "PACIENTES/READ",
        "ENFERMEDADES/READ",
        "CUIDADO_DIARIO/READ", "CUIDADO_DIARIO/CREATE"
    );
    private static final Set<String> CONFIGURABLE_PROFESSIONAL_PERMISSIONS = Set.copyOf(CONFIGURABLE_PROFESSIONAL_KEYS);
    private static final Set<String> CONFIGURABLE_CAREGIVER_PERMISSIONS = Set.copyOf(CONFIGURABLE_CAREGIVER_KEYS);
    private final RepositorioPermisos repositorio;
    private final AuthorizationService authorization = new AuthorizationService();
    public GestionarPermisos(RepositorioPermisos repositorio) { this.repositorio = repositorio; }
    public List<Permiso> listarEfectivosPorRol(Rol target) {
        if (target == null) throw new IllegalArgumentException("El rol es obligatorio.");
        if (target == Rol.ADMINISTRADOR) {
            return AuthorizationService.adminPermissions();
        }
        List<String> keys = target == Rol.CUIDADOR ? CONFIGURABLE_CAREGIVER_KEYS : CONFIGURABLE_PROFESSIONAL_KEYS;
        Map<String, Boolean> configured = new HashMap<>();
        for (Permiso item : repositorio.listarPorRol(target)) {
            configured.put(item.getModulo() + "/" + item.getOperacion(), item.isPermitido());
        }
        List<Permiso> result = new ArrayList<>(keys.size());
        for (String key : keys) {
            int separator = key.indexOf('/');
            String module = key.substring(0, separator);
            String operation = key.substring(separator + 1);
            result.add(new Permiso(module, operation, configured.getOrDefault(key, false)));
        }
        return List.copyOf(result);
    }
    public List<Permiso> listar(Rol actor, Rol target) {
        requireAdministrator(actor);
        requireEffectivePermission(actor, "READ");
        return listarEfectivosPorRol(target);
    }
    public void reemplazar(Rol actor, Rol target, List<Permiso> permissions) {
        requireAdministrator(actor);
        requireEffectivePermission(actor, "UPDATE");
        if (target == null || permissions == null) throw new IllegalArgumentException("La configuración es obligatoria.");
        Set<String> keys = new HashSet<>();
        for (Permiso p : permissions) {
            String key = p.getModulo() + "\u0000" + p.getOperacion();
            if (!keys.add(key)) throw new IllegalArgumentException("Hay permisos duplicados para módulo y operación.");
        }
        repositorio.reemplazarConfiguracion(target, List.copyOf(permissions));
    }
    public void guardar(Rol actor, Rol target, Permiso permission) {
        requireAdministrator(actor);
        requireEffectivePermission(actor, "UPDATE");
        if (target == null || permission == null) throw new IllegalArgumentException("El permiso es obligatorio.");
        repositorio.guardarPermiso(target, permission);
    }
    /** Admins may tune only the predefined day-to-day permissions of professional accounts. */
    public void guardarPermisoProfesional(Rol actor, Rol target, Permiso permission) {
        requireAdministrator(actor);
        if (!authorization.isAllowed(actor, "PERMISOS", "UPDATE", repositorio)
                && !authorization.isAllowed(actor, "PERMISOS", "READ", repositorio)) {
            throw new SecurityException("La configuración no autoriza esta operación de permisos.");
        }
        if ((target != Rol.PROFESIONAL && target != Rol.CUIDADOR) || permission == null) {
            throw new SecurityException("Solo se pueden configurar permisos de los roles Profesional o Cuidador.");
        }
        String key = permission.getModulo() + "/" + permission.getOperacion();
        Set<String> allowedKeys = target == Rol.CUIDADOR ? CONFIGURABLE_CAREGIVER_PERMISSIONS : CONFIGURABLE_PROFESSIONAL_PERMISSIONS;
        if (!allowedKeys.contains(key)) {
            throw new SecurityException("El permiso solicitado no está disponible para configuración desde la interfaz.");
        }
        repositorio.guardarPermiso(target, permission);
    }
    private static void requireAdministrator(Rol actor) {
        if (actor != Rol.ADMINISTRADOR) throw new SecurityException("Solo un administrador puede configurar permisos.");
    }
    private void requireEffectivePermission(Rol actor, String operation) {
        if (!authorization.isAllowed(actor, "PERMISOS", operation, repositorio)) {
            throw new SecurityException("La configuración no autoriza esta operación de permisos.");
        }
    }
}

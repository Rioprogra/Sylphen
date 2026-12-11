import java.sql.*;
import java.util.Scanner;

// CRUD de la tabla USUARIO de sylphen_db, en consola.
// Todo en el main, menú con puro if / else if.
public class Main {
    public static void main(String[] args) throws Exception {
        Scanner sc = new Scanner(System.in);

        // Conexión a MySQL de XAMPP (usuario root, sin contraseña)
        String url = "jdbc:mysql://localhost:3306/sylphen_db";
        Connection con = DriverManager.getConnection(url, "root", "");
        System.out.println("Conectado a sylphen_db");

        int opcion = 0;
        while (opcion != 5) {
            System.out.println("\n--- MENU USUARIOS ---");
            System.out.println("1. Agregar");
            System.out.println("2. Ver todos");
            System.out.println("3. Modificar");
            System.out.println("4. Eliminar");
            System.out.println("5. Salir");
            System.out.print("Opcion: ");
            opcion = Integer.parseInt(sc.nextLine());

            if (opcion == 1) {
                // CREATE
                System.out.print("Nombre: ");
                String nombre = sc.nextLine();
                System.out.print("Usuario: ");
                String usuario = sc.nextLine();
                System.out.print("Correo: ");
                String correo = sc.nextLine();
                System.out.print("Password: ");
                String password = sc.nextLine();

                PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO USUARIO (nombre, usuario, correo, password) VALUES (?, ?, ?, ?)");
                ps.setString(1, nombre);
                ps.setString(2, usuario);
                ps.setString(3, correo);
                ps.setString(4, password);
                ps.executeUpdate();
                System.out.println("Usuario agregado");

            } else if (opcion == 2) {
                // READ
                Statement st = con.createStatement();
                ResultSet rs = st.executeQuery("SELECT * FROM USUARIO");
                while (rs.next()) {
                    System.out.println(rs.getInt("id_usuario") + " | "
                        + rs.getString("nombre") + " | "
                        + rs.getString("usuario") + " | "
                        + rs.getString("correo") + " | "
                        + rs.getString("rol"));
                }

            } else if (opcion == 3) {
                // UPDATE
                System.out.print("ID a modificar: ");
                int id = Integer.parseInt(sc.nextLine());
                System.out.print("Nuevo nombre: ");
                String nombre = sc.nextLine();
                System.out.print("Nuevo correo: ");
                String correo = sc.nextLine();

                PreparedStatement ps = con.prepareStatement(
                    "UPDATE USUARIO SET nombre = ?, correo = ? WHERE id_usuario = ?");
                ps.setString(1, nombre);
                ps.setString(2, correo);
                ps.setInt(3, id);
                int filas = ps.executeUpdate();
                if (filas > 0) {
                    System.out.println("Usuario modificado");
                } else {
                    System.out.println("No existe ese ID");
                }

            } else if (opcion == 4) {
                // DELETE
                System.out.print("ID a eliminar: ");
                int id = Integer.parseInt(sc.nextLine());

                PreparedStatement ps = con.prepareStatement(
                    "DELETE FROM USUARIO WHERE id_usuario = ?");
                ps.setInt(1, id);
                int filas = ps.executeUpdate();
                if (filas > 0) {
                    System.out.println("Usuario eliminado");
                } else {
                    System.out.println("No existe ese ID");
                }

            } else if (opcion == 5) {
                System.out.println("Adios");

            } else {
                System.out.println("Opcion no valida");
            }
        }

        con.close();
    }
}
